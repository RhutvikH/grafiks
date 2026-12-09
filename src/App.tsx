import { Navigate, Route, Routes } from 'react-router-dom'
import { Landing } from '@/pages/Landing'
import { Learn } from '@/pages/Learn'
import { Play } from '@/pages/Play'
import { Start } from '@/pages/Start'
import { Glossary } from '@/pages/Glossary'
import { Sources } from '@/pages/Sources'

export default function App() {
  return (
    <div className="h-full text-text">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/start" element={<Start />} />
        <Route path="/glossary" element={<Glossary />} />
        <Route path="/sources" element={<Sources />} />
        <Route path="/learn/:lessonId" element={<Learn />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/play" element={<Play />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
