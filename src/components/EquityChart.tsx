import { Trade } from "../types";

export default function EquityChart({ trades }: { trades: Trade[] }) {
  const ordered = [...trades].sort((a,b) => a.createdAt - b.createdAt);
  let running = 0;
  const points = ordered.map((t) => { running += Number(t.pnl || 0); return running; });
  if (!points.length) return <div className="empty-chart">No trade data yet.</div>;
  const min = Math.min(0, ...points);
  const max = Math.max(0, ...points);
  const range = Math.max(1, max - min);
  const coords = points.map((v,i) => {
    const x = points.length === 1 ? 50 : (i / (points.length - 1)) * 100;
    const y = 92 - ((v - min) / range) * 78;
    return `${x},${y}`;
  }).join(" ");
  return (
    <div className="equity-wrap">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="equity-svg" aria-label="Equity curve">
        <defs>
          <linearGradient id="equityFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#27ae60" stopOpacity="0.32"/>
            <stop offset="100%" stopColor="#27ae60" stopOpacity="0.02"/>
          </linearGradient>
        </defs>
        <polyline points={`0,96 ${coords} 100,96`} fill="url(#equityFill)" stroke="none"/>
        <polyline points={coords} fill="none" stroke="#27ae60" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
      </svg>
      <div className="equity-meta"><span>Start $0</span><strong className={running >= 0 ? "good-text" : "bad-text"}>${running.toFixed(2)}</strong></div>
    </div>
  );
}
