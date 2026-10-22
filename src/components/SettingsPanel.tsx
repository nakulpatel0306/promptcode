import { ArrowRight, X } from 'lucide-react'
import { DEFAULT_MODELS, type Provider, type Settings } from '../lib/settings'

const PROVIDERS: { id: Provider; name: string; keyHint: string; keyUrl: string }[] = [
  { id: 'anthropic', name: 'Anthropic', keyHint: 'sk-ant-…', keyUrl: 'https://console.anthropic.com/settings/keys' },
  { id: 'openai', name: 'OpenAI', keyHint: 'sk-…', keyUrl: 'https://platform.openai.com/api-keys' },
]

type Props = {
  settings: Settings
  onChange: (settings: Settings) => void
  onClose: () => void
}

export function SettingsPanel({ settings, onChange, onClose }: Props) {
  const active = PROVIDERS.find((p) => p.id === settings.provider)!

  return (
    <div className="overlay" onClick={onClose}>
      <section className="panel settings" onClick={(e) => e.stopPropagation()}>
        <header>
          <h2>Your AI</h2>
          <button className="ghost" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </header>

        <p className="muted">
          steer runs on your own API key. It's stored only in this browser and sent only to the provider you pick.
        </p>

        <div className="segmented" role="radiogroup" aria-label="Provider">
          {PROVIDERS.map((p) => (
            <button
              key={p.id}
              role="radio"
              aria-checked={settings.provider === p.id}
              className={settings.provider === p.id ? 'on' : ''}
              onClick={() => onChange({ ...settings, provider: p.id })}
            >
              {p.name}
            </button>
          ))}
        </div>

        <label>
          API key
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder={active.keyHint}
            value={settings.keys[active.id]}
            onChange={(e) => onChange({ ...settings, keys: { ...settings.keys, [active.id]: e.target.value.trim() } })}
          />
        </label>
        <a className="small" href={active.keyUrl} target="_blank" rel="noreferrer">
          Get your {active.name} API key <ArrowRight size={13} aria-hidden="true" />
        </a>

        <label>
          Model
          <input
            spellCheck={false}
            placeholder={DEFAULT_MODELS[active.id]}
            value={settings.models[active.id]}
            onChange={(e) =>
              onChange({ ...settings, models: { ...settings.models, [active.id]: e.target.value.trim() } })
            }
          />
        </label>

        <button className="primary" onClick={onClose}>
          Done
        </button>
      </section>
    </div>
  )
}
