export default function StatCard({ label, value, tone = "default", hint }: { label: string; value: string; tone?: "default" | "good" | "bad" | "accent"; hint?: string; }) {
  return <div className="stat-card">
    <div className="stat-label">{label}</div>
    <div className={`stat-value ${tone}`}>{value}</div>
    {hint && <div className="stat-hint">{hint}</div>}
  </div>;
}
