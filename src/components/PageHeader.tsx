import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

type Props = {
  title: string;
  subtitle?: string;
  backTo?: string;
  backLabel?: string;
  actions?: ReactNode;
};

export default function PageHeader({ title, subtitle, backTo, backLabel = 'Назад', actions }: Props) {
  return (
    <div className="page-head">
      {backTo && (
        <Link to={backTo} className="back-link">
          ← {backLabel}
        </Link>
      )}
      <div className="page-head__row">
        <div>
          <h1 className="page-head__title">{title}</h1>
          {subtitle && <p className="page-head__sub">{subtitle}</p>}
        </div>
        {actions && <div className="row">{actions}</div>}
      </div>
    </div>
  );
}
