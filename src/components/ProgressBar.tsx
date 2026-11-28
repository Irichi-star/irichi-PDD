type Props = {
  value: number;
  max: number;
  thin?: boolean;
};

export default function ProgressBar({ value, max, thin = false }: Props) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className={`progress${thin ? ' progress--thin' : ''}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <span className="progress__fill" style={{ width: `${percent}%` }} />
    </div>
  );
}
