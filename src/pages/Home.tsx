import { FinalCta } from './home/FinalCta'
import { Hero } from './home/Hero'
import { Loop } from './home/Loop'
import { Practice } from './home/Practice'
import { Research } from './home/Research'
import { Shift } from './home/Shift'
import { SiteFooter } from './home/SiteFooter'
import { useSmoothScroll } from './home/useSmoothScroll'
import { useTitle } from '../lib/title'

export function Home() {
  useTitle('Practice building software with an AI')
  useSmoothScroll()

  return (
    <>
      <main className="home">
        <Hero />
        <Shift />
        <Research />
        <Loop />
        <Practice />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}
