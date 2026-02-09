import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { GameProvider } from '@/context/GameContext';
import { ToastProvider } from '@/components/shared/Toast';
import { AppLayout } from '@/components/layout/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { PlayPage } from '@/pages/PlayPage';
import { ResultsPage } from '@/pages/ResultsPage';
import { AchievementsPage } from '@/pages/AchievementsPage';
import { ScorePage } from '@/pages/ScorePage';
import { SettingsPage } from '@/pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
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
            </Route>
          </Routes>
        </ToastProvider>
      </GameProvider>
    </BrowserRouter>
  );
}
