import { useEffect } from 'react'

// Detail pages pass undefined while their item is missing, so NotFound's own title isn't overwritten.
export function useTitle(page: string | undefined) {
  useEffect(() => {
    if (page) document.title = `${page} – PromptCode`
  }, [page])
}
