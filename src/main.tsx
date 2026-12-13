import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/geist-mono'
import './index.css'
import { Companies } from './pages/Companies'
import { Company } from './pages/Company'
import { Guide } from './pages/Guide'
import { Home } from './pages/Home'
import { Interview } from './pages/Interview'
import { Learn } from './pages/Learn'
import { NotFound } from './pages/NotFound'
import { ProblemPage } from './pages/ProblemPage'
import { Problems } from './pages/Problems'
import { Progress } from './pages/Progress'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="problems" element={<Problems />} />
          <Route path="problems/:id" element={<ProblemPage />} />
          <Route path="interview" element={<Interview />} />
          <Route path="companies" element={<Companies />} />
          <Route path="companies/:slug" element={<Company />} />
          <Route path="progress" element={<Progress />} />
          <Route path="learn" element={<Learn />} />
          <Route path="learn/:slug" element={<Guide />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
