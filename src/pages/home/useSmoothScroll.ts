import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect } from 'react'

// Smooth scrolling and parallax for the home page only: the drill screens have their own scroll panes.
// Any element with data-speed drifts relative to its scroll position. Positive speeds lag behind
// the page like a background layer; negative speeds run ahead of it.
export function useSmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const layers = [...document.querySelectorAll<HTMLElement>('[data-speed]')]
    const lenis = new Lenis({ autoRaf: true, anchors: true })

    const update = () => {
      const middle = window.innerHeight / 2
      for (const el of layers) {
        // Measure the parent, so the layer's own transform doesn't feed back into the next frame.
        const box = (el.parentElement ?? el).getBoundingClientRect()
        if (box.bottom < -400 || box.top > window.innerHeight + 400) continue
        const offset = middle - (box.top + box.height / 2)
        el.style.transform = `translate3d(0, ${(offset * Number(el.dataset.speed)).toFixed(1)}px, 0)`
      }
    }

    update()
    lenis.on('scroll', update)
    window.addEventListener('resize', update)
    return () => {
      lenis.destroy()
      window.removeEventListener('resize', update)
      for (const el of layers) el.style.transform = ''
    }
  }, [])
}
