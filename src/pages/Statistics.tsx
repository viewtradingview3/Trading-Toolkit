import { useMemo } from "react";
import StatCard from "../components/StatCard";
import { useTradeStore } from "../hooks/useTradeStore";

function aggregate<T>(items: T[], key: (item: T) => string, pnl: (item: T) => number, win: (item: T) => boolean) {
  const map: Record<string, { name: string; trades: number; pnl: number; wins: number }> = {};
  items.forEach((item) => {
    const name = key(item) || "Unknown";
    if (!map[name]) map[name] = { name, trades: 0, pnl: 0, wins: 0 };
    map[name].trades++;
    map[name].pnl += pnl(item);
    if (win(item)) map[name].wins++;
  });
  return Object.values(map).sort((a,b) => b.pnl - a.pnl);
}

export default function Statistics() {
  const { trades, loading } = useTradeStore();
  const closed = useMemo(() => trades.filter((t) => t.status !== "Open"), [trades]);

  const strategy = useMemo(() => aggregate(closed, (t) => t.strategy, (t) => Number(t.pnl || 0), (t) => t.status === "Win"), [closed]);
  const pairs = useMemo(() => aggregate(closed, (t) => t.pair, (t) => Number(t.pnl || 0), (t) => t.status === "Win"), [closed]);
  const psychology = useMemo(() => aggregate(closed, (t) => t.psychology, (t) => Number(t.pnl || 0), (t) => t.status === "Win"), [closed]);
  const sessions = useMemo(() => aggregate(closed, (t) => t.session, (t) => Number(t.pnl || 0), (t) => t.status === "Win"), [closed]);
  const weekdays = useMemo(() => aggregate(closed, (t) => new Date(`${t.date}T12:00:00`).toLocaleDateString("en-US", {weekday: "short"}), (t) => Number(t.pnl || 0), (t) => t.status === "Win"), [closed]);

  const mistakes = useMemo(() => {
    const map: Record<string, number> = {};
    closed.forEach((t) => t.mistakes.forEach((m) => map[m] = (map[m] || 0) + 1));
    return Object.entries(map).sort((a,b) => b[1] - a[1]);
  }, [closed]);

  const discipline = useMemo(() => {
    const planTrades = closed.filter((t) => t.followedPlan);
    const offPlan = closed.filter((t) => !t.followedPlan);
    const planPnl = planTrades.reduce((s,t) => s + Number(t.pnl || 0), 0);
    const offPlanPnl = offPlan.reduce((s,t) => s + Number(t.pnl || 0), 0);
    const avgQuality = closed.length ? closed.reduce((s,t) => s + t.qualityScore, 0) / closed.length : 0;
    return { planTrades: planTrades.length, offPlan: offPlan.length, planPnl, offPlanPnl, avgQuality };
  }, [closed]);

  if (loading) return <div className="page-loading">Loading analytics...</div>;
  const net = closed.reduce((s,t) => s + Number(t.pnl || 0), 0);
  const winRate = closed.length ? closed.filter((t) => t.status === "Win").length / closed.length * 100 : 0;

  const PerformanceTable = ({ title, rows }: { title: string; rows: {name:string;trades:number;pnl:number;wins:number}[] }) => <section className="panel analytics-panel">
    <div className="panel-head"><div><span className="eyebrow">BREAKDOWN</span><h2>{title}</h2></div></div>
    <div className="performance-list">{rows.slice(0,10).map((r) => {
      const rate = r.trades ? r.wins/r.trades*100 : 0;
      const max = Math.max(1, ...rows.map((x) => Math.abs(x.pnl)));
      return <div className="performance-row" key={r.name}><div className="performance-name"><strong>{r.name}</strong><span>{r.trades} trades • {rate.toFixed(1)}% win</span></div><div className="performance-bar"><span className={r.pnl >= 0 ? "positive" : "negative"} style={{width: `${Math.max(4, Math.abs(r.pnl)/max*100)}%`}}/></div><strong className={r.pnl >= 0 ? "good-text" : "bad-text"}>${r.pnl.toFixed(2)}</strong></div>;
    })}{!rows.length && <div className="empty-chart">No data yet.</div>}</div>
  </section>;

  return <div className="page">
    <div className="page-heading"><div><span className="eyebrow">DEEP PERFORMANCE REVIEW</span><h1>Statistics & Analytics</h1><p>Find what makes money, what causes losses, and where your execution needs improvement.</p></div></div>
    <div className="stats-grid compact">
      <StatCard label="Closed Trades" value={String(closed.length)} />
      <StatCard label="Win Rate" value={`${winRate.toFixed(1)}%`} tone={winRate >= 50 ? "good" : "bad"} />
      <StatCard label="Net P/L" value={`$${net.toFixed(2)}`} tone={net >= 0 ? "good" : "bad"} />
      <StatCard label="Avg Quality" value={`${discipline.avgQuality.toFixed(0)}/100`} tone={discipline.avgQuality >= 75 ? "good" : "bad"} />
    </div>

    <div className="analytics-grid">
      <PerformanceTable title="Strategy Performance" rows={strategy} />
      <PerformanceTable title="Pair Performance" rows={pairs} />
      <PerformanceTable title="Trading Sessions" rows={sessions} />
      <PerformanceTable title="Psychology Performance" rows={psychology} />
      <PerformanceTable title="Weekday Performance" rows={weekdays} />

      <section className="panel analytics-panel">
        <div className="panel-head"><div><span className="eyebrow">DISCIPLINE AUDIT</span><h2>Plan vs Off-Plan</h2></div></div>
        <div className="discipline-split"><div><span>Followed Plan</span><strong>{discipline.planTrades}</strong><em className={discipline.planPnl >= 0 ? "good-text" : "bad-text"}>${discipline.planPnl.toFixed(2)}</em></div><div><span>Off Plan</span><strong>{discipline.offPlan}</strong><em className={discipline.offPlanPnl >= 0 ? "good-text" : "bad-text"}>${discipline.offPlanPnl.toFixed(2)}</em></div></div>
        <div className="form-section-title">Most Frequent Mistakes</div>
        <div className="mistake-stats">{mistakes.slice(0,8).map(([name,count]) => <div key={name}><span>{name}</span><strong>{count}×</strong></div>)}{!mistakes.length && <p>No mistakes recorded yet.</p>}</div>
      </section>
    </div>
  </div>;
}
