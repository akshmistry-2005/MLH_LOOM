import { Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { CreateLessonPage } from './pages/CreateLessonPage';
import { LessonStagePage } from './pages/LessonStagePage';
import { NotebookPage } from './pages/NotebookPage';
import { GoalsPage } from './pages/GoalsPage';
import { CheckpointTestPage } from './pages/CheckpointTestPage';
import { TrophyShelfPage } from './pages/TrophyShelfPage';
import { FocusModePage } from './pages/FocusModePage';
import { GemmaTestPage } from './pages/GemmaTestPage';
import { MascotShowcasePage } from './pages/MascotShowcasePage';
import { TemplateShowcasePage } from './pages/TemplateShowcasePage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/create" element={<CreateLessonPage />} />
      <Route path="/lesson" element={<LessonStagePage />} />
      <Route path="/lesson/:id" element={<LessonStagePage />} />
      <Route path="/notebook" element={<NotebookPage />} />
      <Route path="/notebook/:id" element={<NotebookPage />} />
      <Route path="/goals" element={<GoalsPage />} />
      <Route path="/goals/test" element={<CheckpointTestPage />} />
      <Route path="/goals/:goalId/test/:checkpointId" element={<CheckpointTestPage />} />
      <Route path="/trophies" element={<TrophyShelfPage />} />
      <Route path="/focus" element={<FocusModePage />} />
      <Route path="/dev/gemma-test" element={<GemmaTestPage />} />
      <Route path="/dev/mascot" element={<MascotShowcasePage />} />
      <Route path="/dev/templates" element={<TemplateShowcasePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
