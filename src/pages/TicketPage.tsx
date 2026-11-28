import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import QuizRunner from '../components/QuizRunner';
import { questionsByTicket, ticketNumbers } from '../data';
import { ticketSession } from '../lib/runs';
import { clearRun, loadRun, saveRun, useProfile } from '../lib/store';
import type { RunSession } from '../types';

function TicketRunner({ ticket, ids }: { ticket: number; ids: string[] }) {
  const navigate = useNavigate();
  const [session, setSession] = useState<RunSession>(() => {
    const saved = loadRun(`ticket:${ticket}`);
    if (saved && saved.kind === 'ticket' && !saved.finished) return saved;
    return ticketSession(ticket, ids);
  });

  const restart = () => {
    clearRun(`ticket:${ticket}`);
    const fresh = ticketSession(ticket, ids);
    saveRun(fresh);
    setSession(fresh);
  };

  const exit = () => {
    if (session.finished) clearRun(`ticket:${ticket}`);
    navigate('/tickets');
  };

  return (
    <QuizRunner
      key={session.startedAt}
      session={session}
      onExit={exit}
      onRestart={restart}
      restartLabel="Пройти заново"
      exitLabel="К списку билетов"
    />
  );
}

export default function TicketPage() {
  const { ticket } = useParams();
  const profile = useProfile();
  const number = Number(ticket);

  if (!ticket || !Number.isInteger(number) || !ticketNumbers.includes(number)) {
    return (
      <EmptyState
        icon="🎫"
        title="Билет не найден"
        text="В базе только 40 билетов категории A/B. Выберите существующий билет в списке."
      >
        <Link to="/tickets" className="btn btn--primary">
          К списку билетов
        </Link>
      </EmptyState>
    );
  }

  const list = questionsByTicket.get(number) ?? [];
  const stat = profile.tickets[String(number)];
  const ids = list.map((question) => question.id);

  return (
    <div className="page-stack">
      <PageHeader
        backTo="/tickets"
        backLabel="Все билеты"
        title={`Билет ${number}`}
        subtitle={`${ids.length} вопросов · мгновенная проверка и пояснения`}
        actions={
          stat ? (
            <span className="chip chip--success">
              Лучший результат: {stat.correct}/{stat.total}
            </span>
          ) : undefined
        }
      />
      <TicketRunner key={number} ticket={number} ids={ids} />
    </div>
  );
}
