import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ProgressBar from '../components/ProgressBar';
import { questionsByTicket, ticketNumbers } from '../data';
import { perfectTicketCount } from '../lib/achievements';
import { plural } from '../lib/format';
import { useProfile } from '../lib/store';

export default function TicketsPage() {
  const profile = useProfile();
  const perfect = perfectTicketCount(profile);
  const attempts = Object.values(profile.tickets).reduce((sum, stat) => sum + stat.attempts, 0);
  const done = Object.keys(profile.tickets).length;

  return (
    <div className="page-stack">
      <PageHeader
        title="Билеты"
        subtitle="40 официальных билетов категории A/B по 20 вопросов. Внутри — мгновенная проверка, пояснение к каждому ответу и подсчёт ошибок."
        actions={
          <Link to="/exam" className="btn btn--primary">
            Пробный экзамен
          </Link>
        }
      />

      <div className="card stack">
        <div className="row row--between">
          <span className="card__label">Прогресс по билетам</span>
          <span className="chip chip--accent">
            {perfect} из {ticketNumbers.length} без ошибок
          </span>
        </div>
        <ProgressBar value={perfect} max={ticketNumbers.length} />
        <div className="runner__counters">
          <span>Начато билетов: {done}</span>
          <span>
            Всего попыток: {attempts} {plural(attempts, ['попытка', 'попытки', 'попыток'])}
          </span>
        </div>
      </div>

      <div className="ticket-grid">
        {ticketNumbers.map((ticket) => {
          const stat = profile.tickets[String(ticket)];
          const list = questionsByTicket.get(ticket) ?? [];
          const isPerfect = Boolean(stat && stat.total >= 20 && stat.correct === stat.total);
          return (
            <Link
              key={ticket}
              to={`/tickets/${ticket}`}
              className={`ticket-cell${isPerfect ? ' is-perfect' : ''}`}
            >
              <span className="ticket-cell__top">
                <span className="ticket-cell__num">{ticket}</span>
                {isPerfect ? (
                  <span className="chip chip--success">✓</span>
                ) : stat ? (
                  <span className="chip">{Math.round((stat.correct / Math.max(stat.total, 1)) * 100)}%</span>
                ) : (
                  <span className="chip">{list.length}</span>
                )}
              </span>
              <span className="ticket-cell__meta">
                {stat
                  ? `Лучший: ${stat.correct}/${stat.total}`
                  : `${list.length} вопросов · не пройден`}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
