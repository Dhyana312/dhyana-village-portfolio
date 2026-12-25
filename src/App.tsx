import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GameWorld } from './components/GameWorld';
import { VillageIntroPage } from './pages/VillageIntroPage';

const LazyAdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<VillageIntroPage />} />
        <Route path="/trail" element={<GameWorld />} />
        <Route path="/welcome" element={<GameWorld initialLocationId="welcome" />} />
        <Route path="/skills" element={<GameWorld initialLocationId="skills" />} />
        <Route path="/experience" element={<GameWorld initialLocationId="experience" />} />
        <Route path="/projects" element={<GameWorld initialLocationId="projects" />} />
        <Route path="/education" element={<GameWorld initialLocationId="education" />} />
        <Route path="/connect" element={<GameWorld initialLocationId="connect" />} />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<div className="min-h-screen bg-[#FFF2D5]" />}>
              <LazyAdminDashboard />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
