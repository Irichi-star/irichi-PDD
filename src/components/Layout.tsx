import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { onAchievementUnlocked, useProfile } from '../lib/store';
import { levelInfo } from '../lib/level';
import type { Achievement } from '../lib/achievements';
import { playSound } from '../lib/sound';

const NAV = [
  { to: '/', label: 'Главная', end: true },
  { to: '/tickets', label: 'Билеты', end: false },
  { to: '/themes', label: 'Темы', end: false },
  { to: '/marathon', label: 'Марафон', end: false },
  { to: '/exam', label: 'Экзамен', end: false },
  { to: '/mistakes', label: 'Ошибки', end: false },
  { to: '/favorites', label: 'Избранное', end: false },
  { to: '/stats', label: 'Прогресс', end: false },
];

type Toast = Achievement & { key: number };

function AchievementToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const profile = useProfile();

  useEffect(() => {
    let counter = 0;
    return onAchievementUnlocked((achievement) => {
      counter += 1;
      const key = Date.now() + counter;
      setToasts((prev) => [...prev, { ...achievement, key }]);
      playSound('achievement', profile.settings.sound);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((toast) => toast.key !== key));
      }, 4200);
    });
  }, [profile.settings.sound]);

  if (toasts.length === 0) return null;

  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className="toast" key={toast.key}>
          <span className="toast__icon" aria-hidden="true">{toast.icon}</span>
          <div>
            <div className="toast__title">Достижение: {toast.title}</div>
            <div className="toast__text">{toast.description}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Layout() {
  const profile = useProfile();
  const level = levelInfo(profile.xp);
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="app">
      <header className="header">
        <div className="header__inner">
          <NavLink to="/" className="logo" aria-label="ПДД Rush — на главную">
            <span className="logo__mark" aria-hidden="true" />
            <span className="logo__text">
              ПДД <b>Rush</b>
            </span>
          </NavLink>

          <nav className="nav" aria-label="Основная навигация">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav__link${isActive ? ' is-active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header__stats">
            <NavLink to="/stats" className="level-chip" title={`${level.title} · ${level.inLevel} из ${level.need} XP`}>
              <span className="level-chip__lv">LVL {level.level}</span>
              <span className="level-chip__bar">
                <span style={{ width: `${Math.round(level.progress * 100)}%` }} />
              </span>
            </NavLink>
            {profile.streakDays > 0 && (
              <span className="chip chip--fire" title={`Занятия ${profile.streakDays} дн. подряд`}>
                🔥 {profile.streakDays}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="page">
        <Outlet />
      </main>

      <footer className="footer">
        <span>ПДД Rush — тренажёр билетов категории A/B · 800 вопросов</span>
        <span className="footer__muted">
          Данные и пояснения: drom.ru · личный образовательный проект, не связан с ГИБДД
        </span>
      </footer>

      <AchievementToasts />
    </div>
  );
}
