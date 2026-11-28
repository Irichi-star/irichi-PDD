import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ProgressBar from '../components/ProgressBar';
import { meta, questionNumberLabel, questionsById, themes, ticketNumbers } from '../data';
import { achievements, mistakeIds, perfectThemeCount, perfectTicketCount } from '../lib/achievements';
import { formatDateTime, formatDuration, formatPercent, plural } from '../lib/format';
import { levelInfo } from '../lib/level';
import { clearAllProgress, setSound, useProfile } from '../lib/store';

export default function StatsPage() {
  const profile = useProfile();
  const level = levelInfo(profile.xp);
  const accuracy = profile.answered > 0 ? Math.round((profile.correct / profile.answered) * 100) : 0;
  const unlockedIds = new Set(profile.achievements);
  const mistakes = mistakeIds(profile);
  const ticketsStarted = ticketNumbers.filter((ticket) => profile.tickets[String(ticket)]).length;
  const sessions = profile.sessions;

  const mistakeItems: { question: NonNullable<ReturnType<typeof questionsById.get>>; entry: NonNullable<(typeof profile.mistakes)[string]> }[] = [];
  for (const id of mistakes) {
    const question = questionsById.get(id);
    const entry = profile.mistakes[id];
    if (question && entry) mistakeItems.push({ question, entry });
  }
  mistakeItems.sort((a, b) => b.entry.lastAt - a.entry.lastAt);
  const recentMistakes = mistakeItems.slice(0, 6);

  const toggleSound = () => setSound(!profile.settings.sound);
  const reset = () => {
    const ok = window.confirm(
      'Удалить весь прогресс? Билеты, марафоны, экзамены, достижения и избранное будут сброшены.',
    );
    if (ok) clearAllProgress();
  };

  return (
    <div className="page-stack">
      <PageHeader
        title="Прогресс"
        subtitle="Уровень, точность, билеты, темы, достижения и история заездов. Всё хранится в этом браузере."
        actions={
          <button type="button" className="btn btn--ghost" onClick={toggleSound}>
            {profile.settings.sound ? '🔊 Звук включён' : '🔇 Звук выключен'}
          </button>
        }
      />

      <section className="grid grid--2">
        <div className="card stack">
          <div className="hero__level">
            <div className="hero__level-badge">LVL {level.level}</div>
            <div style={{ flex: 1 }}>
              <div className="hero__level-title">{level.title}</div>
              <div className="muted small">
                {level.inLevel} / {level.need} XP до следующего уровня
              </div>
            </div>
            <span className="chip chip--accent">{profile.xp} XP</span>
          </div>
          <ProgressBar value={level.inLevel} max={level.need} />
          <div className="runner__counters">
            <span>🔥 Серия: {profile.streakDays} {plural(profile.streakDays, ['день', 'дня', 'дней'])}</span>
            <span>⚡ Лучшая серия: {profile.bestCombo}</span>
          </div>
        </div>

        <div className="card stack">
          <span className="card__label">База и данные</span>
          <p className="muted small" style={{ margin: 0 }}>
            {meta.questions} вопросов · {meta.questionsWithImage} с картинками · {meta.themes} тем.
            Обновлено {meta.scrapedAt}. Прогресс хранится в localStorage — очистка данных сайта его сбросит.
          </p>
          <div className="row">
            <Link to="/tickets" className="btn btn--sm">
              К билетам
            </Link>
            <button type="button" className="btn btn--danger btn--sm" onClick={reset}>
              Сбросить прогресс
            </button>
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
          <div className="stat__value">{profile.correct}</div>
          <div className="stat__label">Верных</div>
        </div>
        <div className="stat">
          <div className="stat__value">{mistakes.length}</div>
          <div className="stat__label">Ошибок в работе</div>
        </div>
        <div className="stat">
          <div className="stat__value">{profile.favorites.length}</div>
          <div className="stat__label">В избранном</div>
        </div>
        <div className="stat">
          <div className="stat__value">{sessions.length}</div>
          <div className="stat__label">Заездов</div>
        </div>
      </section>

      <section className="card stack">
        <div className="section-head">
          <h2>Достижения</h2>
          <span className="chip chip--accent">
            {unlockedIds.size} из {achievements.length}
          </span>
        </div>
        <ProgressBar value={unlockedIds.size} max={achievements.length} />
        <div className="achievement-grid">
          {achievements.map((achievement) => {
            const unlocked = unlockedIds.has(achievement.id);
            return (
              <div
                key={achievement.id}
                className={`achievement${unlocked ? ' is-unlocked' : ''}`}
                title={achievement.description}
              >
                <span className="achievement__icon">{unlocked ? achievement.icon : '🔒'}</span>
                <div>
                  <div className="achievement__title">{achievement.title}</div>
                  <div className="achievement__text">{achievement.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card stack">
        <div className="section-head">
          <h2>Билеты</h2>
          <Link to="/tickets" className="section-head__link">
            Все билеты →
          </Link>
        </div>
        <div className="runner__counters">
          <span>
            ✅ {perfectTicketCount(profile)} из {ticketNumbers.length} без ошибок
          </span>
          <span>
            📗 начато {ticketsStarted} из {ticketNumbers.length}
          </span>
        </div>
        <div className="ticket-grid">
          {ticketNumbers.map((ticket) => {
            const stat = profile.tickets[String(ticket)];
            const perfect = Boolean(stat && stat.total >= 20 && stat.correct === stat.total);
            return (
              <Link
                key={ticket}
                to={`/tickets/${ticket}`}
                className={`ticket-cell${perfect ? ' is-perfect' : ''}`}
              >
                <span className="ticket-cell__top">
                  <span className="ticket-cell__num">{ticket}</span>
                  <span className={`ticket-cell__score${perfect ? ' is-good' : ''}`}>
                    {stat ? `${stat.correct}/${stat.total}` : '—'}
                  </span>
                </span>
                <span className="ticket-cell__meta">
                  {stat
                    ? `${formatPercent(stat.correct, stat.total)} · ${stat.attempts} ${plural(stat.attempts, ['попытка', 'попытки', 'попыток'])}`
                    : 'не пройден'}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="card stack">
        <div className="section-head">
          <h2>Темы</h2>
          <span className="chip">{perfectThemeCount(profile)} закрыто без ошибок</span>
        </div>
        <div className="grid grid--2">
          {themes.map((theme) => {
            const stat = profile.themes[theme.slug];
            return (
              <Link
                key={theme.slug}
                to={`/themes/${theme.slug}`}
                className="card card--link stack"
                style={{ gap: 8 }}
              >
                <div className="row row--between">
                  <strong>{theme.title}</strong>
                  <span className="chip">{stat ? formatPercent(stat.correct, stat.total) : '—'}</span>
                </div>
                <ProgressBar
                  value={stat?.correct ?? 0}
                  max={Math.max(stat?.total ?? 0, theme.questions.length)}
                  thin
                />
                <span className="muted small">
                  {theme.questions.length} вопросов
                  {stat ? ` · ${stat.attempts} ${plural(stat.attempts, ['заезд', 'заезда', 'заездов'])}` : ' · не начата'}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid grid--2">
        <div className="card stack">
          <div className="section-head">
            <h2>Марафон</h2>
            <Link to="/marathon" className="section-head__link">
              Заезд →
            </Link>
          </div>
          <div className="stats-strip" style={{ padding: 0 }}>
            <div className="stat">
              <div className="stat__value">{profile.counters.marathonFinished}</div>
              <div className="stat__label">Финишей</div>
            </div>
            <div className="stat">
              <div className="stat__value">{profile.counters.marathonPerfect}</div>
              <div className="stat__label">Без ошибок</div>
            </div>
          </div>
          <div className="runner__counters" style={{ display: 'block' }}>
            <div>
              ⏱ Лучшее время:{' '}
              <strong>
                {profile.marathon.bestTimeMs === null ? '—' : formatDuration(profile.marathon.bestTimeMs)}
              </strong>
            </div>
            <div>
              🎯 Лучшая точность:{' '}
              <strong>
                {profile.marathon.bestAccuracy === null
                  ? '—'
                  : `${Math.round(profile.marathon.bestAccuracy * 100)}%`}
              </strong>
            </div>
            <div>
              📅 Последний финиш:{' '}
              {profile.marathon.lastFinishedAt === null
                ? '—'
                : formatDateTime(profile.marathon.lastFinishedAt)}
            </div>
          </div>
        </div>

        <div className="card stack">
          <div className="section-head">
            <h2>Экзамен</h2>
            <Link to="/exam" className="section-head__link">
              Сдать →
            </Link>
          </div>
          <div className="stats-strip" style={{ padding: 0 }}>
            <div className="stat">
              <div className="stat__value">{profile.counters.examsPassed}</div>
              <div className="stat__label">Сдано</div>
            </div>
            <div className="stat">
              <div className="stat__value">{profile.counters.examsFailed}</div>
              <div className="stat__label">Не сдано</div>
            </div>
            <div className="stat">
              <div className="stat__value">{profile.counters.examPerfect}</div>
              <div className="stat__label">20 из 20</div>
            </div>
          </div>
          <p className="muted small" style={{ margin: 0 }}>
            20 вопросов, 20 минут, максимум две ошибки. Проверка — только после завершения.
          </p>
        </div>
      </section>

      {recentMistakes.length > 0 && (
        <section className="card stack">
          <div className="section-head">
            <h2>Последние ошибки</h2>
            <Link to="/mistakes" className="section-head__link">
              Тренировать {mistakes.length} →
            </Link>
          </div>
          <div className="list-plain">
            {recentMistakes.map(({ question, entry }) => (
              <Link key={question.id} to={`/tickets/${question.ticket}`} className="session-row">
                <div>
                  <div className="session-row__question">{question.text}</div>
                  <div className="session-row__meta">
                    {questionNumberLabel(question)} · ошибок: {entry.wrong}
                  </div>
                </div>
                <div className="session-row__score">→</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="card stack">
        <div className="section-head">
          <h2>История заездов</h2>
          <span className="chip">Последние {sessions.length}</span>
        </div>
        {sessions.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Пока ни одного завершённого заезда. Начните с{' '}
            <Link to="/tickets">первого билета</Link> или{' '}
            <Link to="/marathon">марафона</Link>.
          </p>
        ) : (
          <div className="list-plain">
            {sessions.map((session) => (
              <div key={`${session.key}-${session.finishedAt}`} className="session-row">
                <div>
                  <div className="session-row__title">{session.title}</div>
                  <div className="session-row__meta">
                    {formatDateTime(session.finishedAt)} · {formatDuration(session.durationMs)}
                  </div>
                </div>
                <div className="session-row__score">
                  {session.correct}/{session.total}
                  <div className="session-row__meta">
                    {formatPercent(session.correct, session.total)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

