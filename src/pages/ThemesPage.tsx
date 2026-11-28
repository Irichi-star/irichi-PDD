import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ProgressBar from '../components/ProgressBar';
import { themes } from '../data';
import { perfectThemeCount } from '../lib/achievements';
import { questionsLabel } from '../lib/format';
import { useProfile } from '../lib/store';

export default function ThemesPage() {
  const profile = useProfile();
  const perfect = perfectThemeCount(profile);

  return (
    <div className="page-stack">
      <PageHeader
        title="Темы"
        subtitle="26 тем Drom: знаки, разметка, обгон, проезд перекрёстков и другие. В каждой тренировке — до 20 случайных вопросов темы."
        actions={
          <Link to="/marathon" className="btn btn--ghost">
            Марафон 800
          </Link>
        }
      />

      <div className="card stack">
        <div className="row row--between">
          <span className="card__label">Темы без ошибок</span>
          <span className="chip chip--accent">
            {perfect} из {themes.length}
          </span>
        </div>
        <ProgressBar value={perfect} max={themes.length} />
      </div>

      <div className="grid">
        {themes.map((theme) => {
          const stat = profile.themes[theme.slug];
          const percent = stat ? Math.round((stat.correct / Math.max(stat.total, 1)) * 100) : 0;
          return (
            <Link key={theme.slug} to={`/themes/${theme.slug}`} className="topic-row">
              <div>
                <div className="topic-row__title">{theme.title}</div>
                <div className="topic-row__meta">
                  {questionsLabel(theme.questions.length)}
                  {stat ? ` · лучший результат ${stat.correct}/${stat.total}` : ' · не пройдена'}
                </div>
              </div>
              <span className={`chip${stat && percent === 100 ? ' chip--success' : ''}`}>
                {stat ? `${percent}%` : '—'}
              </span>
              <div className="topic-row__bar">
                <ProgressBar value={stat?.correct ?? 0} max={stat?.total ?? 1} thin />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
