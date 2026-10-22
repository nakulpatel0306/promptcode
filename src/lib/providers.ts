import { extractJson } from './messages'
import { DEFAULT_MODELS, type Settings } from './settings'

export const modelFor = (settings: Settings) => settings.models[settings.provider] || DEFAULT_MODELS[settings.provider]

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

export type Reply = { text: string; inputTokens: number; outputTokens: number }

// SDKs load on first use to keep the initial page small. Calls go straight from the browser to the provider with the user's own key; there is no backend.
export async function sendChat(settings: Settings, system: string, messages: ChatMessage[]): Promise<Reply> {
  const apiKey = settings.keys[settings.provider]
  const model = modelFor(settings)
  if (!apiKey) throw new Error('Add an API key in settings first.')

  if (settings.provider === 'anthropic') {
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
    const response = await client.messages.create({ model, max_tokens: 16000, system, messages })
    if (response.stop_reason === 'refusal') throw new Error('The model declined to answer. Try rephrasing.')
    const text = response.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('\n')
    return { text, inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens }
  }

  const { default: OpenAI } = await import('openai')
  const client = new OpenAI({ apiKey, dangerouslyAllowBrowser: true })
  let response
  try {
    response = await client.chat.completions.create({
      model,
      messages: [{ role: 'system', content: system }, ...messages],
    })
  } catch (err) {
    // OpenAI's error responses omit CORS headers, so a bad key reaches the browser as a network failure.
    if (err instanceof OpenAI.APIConnectionError) {
      throw new Error("Couldn't get a response from OpenAI. Check your API key and model name in settings, or your connection.")
    }
    throw err
  }
  return {
    text: response.choices[0]?.message.content ?? '',
    inputTokens: response.usage?.prompt_tokens ?? 0,
    outputTokens: response.usage?.completion_tokens ?? 0,
  }
}

// Both SDKs attach the HTTP status to API errors; the raw messages are JSON dumps.
export function describeError(err: unknown, settings: Settings): string {
  const status = (err as { status?: number }).status
  if (status === 401) return 'Your API key was rejected. Check it in settings.'
  if (status === 404) return `Model "${modelFor(settings)}" wasn't found. Check the model name in settings.`
  if (status === 429) return 'Rate limited by your provider. Wait a moment and try again.'
  if (status && status >= 500) return 'The provider is having trouble. Try again in a moment.'
  return err instanceof Error ? err.message : String(err)
}

// Graders and the interviewer need structured answers. Models occasionally wrap or truncate JSON, so retry once.
export async function askJson<T>(settings: Settings, system: string, prompt: string): Promise<{ value: T; tokens: number }> {
  let tokens = 0
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = await sendChat(settings, system, [{ role: 'user', content: prompt }])
    tokens += reply.inputTokens + reply.outputTokens
    try {
      return { value: extractJson<T>(reply.text), tokens }
    } catch {
      // fall through to retry
    }
  }
  throw new Error("The grader's answer couldn't be read. Try again.")
}
