import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import BlitzPage from './pages/BlitzPage';
import ExamPage from './pages/ExamPage';
import FavoritesPage from './pages/FavoritesPage';
import HomePage from './pages/HomePage';
import MarathonPage from './pages/MarathonPage';
import MistakesPage from './pages/MistakesPage';
import NotFoundPage from './pages/NotFoundPage';
import StatsPage from './pages/StatsPage';
import ThemePage from './pages/ThemePage';
import ThemesPage from './pages/ThemesPage';
import TicketPage from './pages/TicketPage';
import TicketsPage from './pages/TicketsPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="tickets" element={<TicketsPage />} />
        <Route path="tickets/:ticket" element={<TicketPage />} />
        <Route path="themes" element={<ThemesPage />} />
        <Route path="themes/:slug" element={<ThemePage />} />
        <Route path="marathon" element={<MarathonPage />} />
        <Route path="exam" element={<ExamPage />} />
        <Route path="blitz" element={<BlitzPage />} />
        <Route path="mistakes" element={<MistakesPage />} />
        <Route path="favorites" element={<FavoritesPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
