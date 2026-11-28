import { Link } from 'react-router-dom';
import ProgressBar from '../components/ProgressBar';
import { meta, ticketNumbers } from '../data';
import { achievements, mistakeIds, perfectThemeCount, perfectTicketCount } from '../lib/achievements';
import { loadBlitzRecord } from '../lib/blitz';
import { formatDateTime, formatDuration } from '../lib/format';
import { levelInfo } from '../lib/level';
import { useProfile, useRuns } from '../lib/store';

export default function HomePage() {
  const profile = useProfile();
  const runs = useRuns();
  const level = levelInfo(profile.xp);
  const accuracy = profile.answered > 0 ? Math.round((profile.correct / profile.answered) * 100) : 0;
  const mistakes = mistakeIds(profile).length;
  const perfectTickets = perfectTicketCount(profile);
  const unlockedIds = new Set(profile.achievements);
  const unlocked = achievements.filter((achievement) => unlockedIds.has(achievement.id));

  const marathonRun = runs.marathon;
  const activeMarathon = marathonRun && !marathonRun.finished ? marathonRun : null;
  const activeTicket = Object.values(runs).find((run) => run.kind === 'ticket' && !run.finished) ?? null;
  const lastSessions = profile.sessions.slice(0, 4);
  const blitz = loadBlitzRecord();

  const modes = [
    {
      to: '/tickets',
      icon: '🎫',
      title: 'Билеты',
      text: '40 билетов по 20 вопросов с пояснениями и мгновенной проверкой.',
      meta: `${perfectTickets} из ${ticketNumbers.length} без ошибок`,
    },
    {
      to: '/themes',
      icon: '🧭',
      title: 'Темы',
      text: 'Знаки, разметка, обгон, перекрёстки — тренировка по слабым местам.',
      meta: `${perfectThemeCount(profile)} тем закрыто`,
    },
    {
      to: '/marathon',
      icon: '🏁',
      title: 'Марафон 800',
      text: 'Все вопросы базы подряд. Проверка выносливости и внимания.',
      meta: `${profile.counters.marathonFinished} пройдено`,
    },
    {
      to: '/exam',
      icon: '🎓',
      title: 'Экзамен',
      text: '20 случайных вопросов, 20 минут и максимум две ошибки.',
      meta: `${profile.counters.examsPassed} сдано`,
    },
    {
      to: '/blitz',
      icon: '⚡',
      title: 'Блиц',
      text: '45 секунд, 3 жизни: верный ответ или ловушка? Разминка на скорость с разбором.',
      meta: blitz.bestScore > 0 ? `рекорд ${blitz.bestScore}` : 'новый режим',
    },
    {
      to: '/mistakes',
      icon: '🛠️',
      title: 'Работа над ошибками',
      text: 'Вопросы, где последний ответ был неверным. Верный ответ закрывает вопрос.',
      meta: `${mistakes} в работе`,
    },
    {
      to: '/favorites',
      icon: '⭐',
      title: 'Избранное',
      text: 'Личная подборка сложных вопросов, отмеченных звёздочкой.',
      meta: `${profile.favorites.length} сохранено`,
    },
  ];

  return (
    <div className="page-stack">
      <section className="hero">
        <div className="card hero__main">
          <span className="hero__eyebrow">🚗 ПДД Rush · категория A/B</span>
          <h1 className="hero__title">
            Билеты ПДД как <em>аркада</em>, а не зубрёжка
          </h1>
          <p className="hero__subtitle">
            {meta.questions} вопросов с картинками и пояснениями. Мгновенная проверка, серии, XP и
            достижения — заезжайте в билет, тему или сразу в марафон.
          </p>
          <div className="hero__actions">
            {activeMarathon ? (
              <Link to="/marathon" className="btn btn--primary btn--lg">
                Продолжить марафон · {activeMarathon.records.length}/{activeMarathon.queue.length}
              </Link>
            ) : (
              <Link to="/marathon" className="btn btn--primary btn--lg">
                Начать марафон 800
              </Link>
            )}
            {activeTicket ? (
              <Link to={`/tickets/${activeTicket.meta?.ticket ?? ''}`} className="btn">
                Продолжить билет {activeTicket.meta?.ticket} · {activeTicket.records.length}/
                {activeTicket.queue.length}
              </Link>
            ) : (
              <Link to="/tickets" className="btn">
                Выбрать билет
              </Link>
            )}
            <Link to="/exam" className="btn btn--ghost">
              Экзамен · 20 минут
            </Link>
          </div>
          <div className="row" style={{ marginTop: 18, gap: 6 }}>
            <span className="chip">🚦 {meta.questions} вопросов</span>
            <span className="chip">🖼 {meta.questionsWithImage} с картинками</span>
            <span className="chip">🧭 {meta.themes} тем</span>
          </div>
        </div>


        <div className="hero__side">
          <div className="card hero__level">
            <div className="hero__level-badge">LVL {level.level}</div>
            <div style={{ flex: 1 }}>
              <div className="hero__level-title">{level.title}</div>
              <div className="muted small">
                {level.inLevel} / {level.need} XP до следующего уровня
              </div>
              <div style={{ marginTop: 8 }}>
                <ProgressBar value={level.inLevel} max={level.need} thin />
              </div>
            </div>
          </div>

          <div className="grid grid--2" style={{ gap: 10 }}>
            <div className="stat">
              <div className="stat__value">{profile.xp}</div>
              <div className="stat__label">XP всего</div>
            </div>
            <div className="stat">
              <div className="stat__value">🔥 {profile.streakDays}</div>
              <div className="stat__label">Дней подряд</div>
            </div>
          </div>

          <div className="card card--tight stack">
            <div className="row row--between">
              <span className="card__label">Достижения</span>
              <Link to="/stats" className="section-head__link">
                Все →
              </Link>
            </div>
            <div className="row row--between">
              <strong>
                {unlocked.length} из {achievements.length}
              </strong>
              <span className="row" style={{ gap: 4 }}>
                {unlocked.slice(-5).map((achievement) => (
                  <span key={achievement.id} title={achievement.title} style={{ fontSize: 20 }}>
                    {achievement.icon}
                  </span>
                ))}
              </span>
            </div>
            <ProgressBar value={unlocked.length} max={achievements.length} thin />
          </div>
        </div>
      </section>

      <section className="stats-strip">
        <div className="stat">
          <div className="stat__value">{profile.answered}</div>
          <div className="stat__label">Ответов</div>
        </div>
        <div className="stat">
          <div className="stat__value">{accuracy}%</div>
          <div className="stat__label">Точность</div>
        </div>
        <div className="stat">
          <div className="stat__value">{profile.bestCombo}</div>
          <div className="stat__label">Лучшая серия</div>
        </div>
        <div className="stat">
          <div className="stat__value">{perfectTickets}</div>
          <div className="stat__label">Билетов на отлично</div>
        </div>
        <div className="stat">
          <div className="stat__value">{mistakes}</div>
          <div className="stat__label">В работе над ошибками</div>
        </div>
      </section>

      <section className="stack">
        <div className="section-head">
          <h2>Режимы</h2>
          <Link to="/stats" className="section-head__link">
            Прогресс →
          </Link>
        </div>
        <div className="grid grid--3">
          {modes.map((mode) => (
            <Link key={mode.to} to={mode.to} className="card card--link mode-card">
              <div className="mode-card__top">
                <span className="mode-card__icon">{mode.icon}</span>
                <span className="mode-card__go">→</span>
              </div>
              <h3>{mode.title}</h3>
              <p className="mode-card__text">{mode.text}</p>
              <div className="mode-card__meta">
                <span className="chip">{mode.meta}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {lastSessions.length > 0 && (
        <section className="card stack">
          <div className="section-head">
            <h2>Последние заезды</h2>
            <Link to="/stats" className="section-head__link">
              История →
            </Link>
          </div>
          <div className="list-plain">
            {lastSessions.map((session) => (
              <div key={`${session.key}-${session.finishedAt}`} className="session-row">
                <div>
                  <div className="session-row__title">{session.title}</div>
                  <div className="session-row__meta">
                    {formatDateTime(session.finishedAt)} · {formatDuration(session.durationMs)}
                  </div>
                </div>
                <div className="session-row__score">
                  {session.correct}/{session.total}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
