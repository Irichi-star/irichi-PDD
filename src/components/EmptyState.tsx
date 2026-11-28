import type { ReactNode } from 'react';

type Props = {
  icon: string;
  title: string;
  text?: string;
  children?: ReactNode;
};

export default function EmptyState({ icon, title, text, children }: Props) {
  return (
    <div className="empty card">
      <span className="empty__icon" aria-hidden="true">
        {icon}
      </span>
      <h3>{title}</h3>
      {text && <p className="empty__text">{text}</p>}
      {children}
    </div>
  );
}
