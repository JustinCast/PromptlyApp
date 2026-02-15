import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { GameProvider } from '@/context/GameContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/components/shared/Toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { PlayPage } from '@/pages/PlayPage';
import { ResultsPage } from '@/pages/ResultsPage';
import { AchievementsPage } from '@/pages/AchievementsPage';
import { ScorePage } from '@/pages/ScorePage';
import { SettingsPage } from '@/pages/SettingsPage';
import { LearnPage } from '@/pages/LearnPage';
import { TrackPage } from '@/pages/TrackPage';
import { LessonPage } from '@/pages/LessonPage';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <GameProvider>
          <ToastProvider>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/play" element={<PlayPage />} />
                <Route path="/play/results" element={<ResultsPage />} />
                <Route path="/score" element={<ScorePage />} />
                <Route path="/achievements" element={<AchievementsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/learn" element={<LearnPage />} />
                <Route path="/learn/:trackId" element={<TrackPage />} />
                <Route path="/learn/:trackId/:lessonId" element={<LessonPage />} />
              </Route>
            </Routes>
          </ToastProvider>
        </GameProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
