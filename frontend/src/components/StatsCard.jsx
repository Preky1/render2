export default function StatsCard({ title, value, tone = 'default' }) {
  return (
    <div className={`stats-card tone-${tone}`}>
      <p className="stats-title">{title}</p>
      <p className="stats-value">{value}</p>
    </div>
  );
}
