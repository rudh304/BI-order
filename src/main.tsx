import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Home } from './pages/Home'
import { RouteFocus } from './components/RouteFocus'
import { SiteFooter } from './components/SiteFooter'
import { StationPage } from './pages/StationPage'
import { ManagerIndex } from './pages/ManagerIndex'
import { ChapterPage } from './pages/ChapterPage'
import { KitchenHub } from './pages/kitchen/KitchenHub'
import { MixedQuiz } from './pages/kitchen/MixedQuiz'
import { Traps } from './pages/kitchen/Traps'
import { CasePlay, CasesList } from './pages/kitchen/Cases'
import { Mistakes } from './pages/kitchen/Mistakes'
import { Cards } from './pages/kitchen/Cards'
import { Night } from './pages/kitchen/Night'
import { SectionQuiz } from './pages/kitchen/SectionQuiz'
import { LabPage, LabsList } from './pages/kitchen/LabsPages'
import './styles.css'
import './kitchen.css'
import './story.css'
import './labs.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <RouteFocus />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/station/:n" element={<StationPage />} />
        <Route path="/station/:n/:step" element={<StationPage />} />
        <Route path="/manager" element={<ManagerIndex />} />
        <Route path="/manager/:ch" element={<ChapterPage />} />
        <Route path="/kitchen" element={<KitchenHub />} />
        <Route path="/kitchen/mixed" element={<MixedQuiz />} />
        <Route path="/kitchen/traps" element={<Traps />} />
        <Route path="/kitchen/cases" element={<CasesList />} />
        <Route path="/kitchen/cases/:id" element={<CasePlay />} />
        <Route path="/kitchen/mistakes" element={<Mistakes />} />
        <Route path="/kitchen/cards" element={<Cards />} />
        <Route path="/kitchen/night" element={<Night />} />
        <Route path="/kitchen/section/:ch/:sec" element={<SectionQuiz />} />
        <Route path="/kitchen/labs" element={<LabsList />} />
        <Route path="/kitchen/labs/:id" element={<LabPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <SiteFooter />
    </BrowserRouter>
  </StrictMode>,
)
