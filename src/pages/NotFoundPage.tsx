import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

export default function NotFoundPage() {
  return (
    <EmptyState
      icon="🧭"
      title="Страница не найдена"
      text="Похоже, такой билет или маршрут ещё не проложен. Вернитесь на главную и выберите режим тренировки."
    >
      <Link to="/" className="btn btn--primary">
        На главную
      </Link>
    </EmptyState>
  );
}
