import { useMemo } from "react";
import EquityChart from "../components/EquityChart";
import StatCard from "../components/StatCard";
import { useTradeStore } from "../hooks/useTradeStore";
import { tradeRR } from "../utils/trades";

export default function Dashboard() {
  const { trades, loading, storageMode } = useTradeStore();

  const stats = useMemo(() => {
    const closed = trades.filter((t) => t.status !== "Open");
    const wins = closed.filter((t) => t.status === "Win");
    const losses = closed.filter((t) => t.status === "Loss");
    const be = closed.filter((t) => t.status === "BE");
    const pnl = closed.reduce((s,t) => s + Number(t.pnl || 0), 0);
    const grossWin = wins.reduce((s,t) => s + Math.max(0, Number(t.pnl || 0)), 0);
    const grossLoss = Math.abs(losses.reduce((s,t) => s + Math.min(0, Number(t.pnl || 0)), 0));
    const winRate = closed.length ? wins.length / closed.length * 100 : 0;
    const avgRisk = closed.length ? closed.reduce((s,t) => s + Number(t.riskPercent || 0), 0) / closed.length : 0;
    const profitFactor = grossLoss ? grossWin / grossLoss : grossWin;
    const expectancy = closed.length ? pnl / closed.length : 0;
    const rr = closed.length ? closed.reduce((s,t) => s + tradeRR(t), 0) / closed.length : 0;
    const largestWin = Math.max(0, ...closed.map((t) => Number(t.pnl || 0)));
    const largestLoss = Math.min(0, ...closed.map((t) => Number(t.pnl || 0)));

    const pairMap: Record<string, number> = {};
    const strategyMap: Record<string, number> = {};
    closed.forEach((t) => {
      pairMap[t.pair] = (pairMap[t.pair] || 0) + Number(t.pnl || 0);
      strategyMap[t.strategy] = (strategyMap[t.strategy] || 0) + Number(t.pnl || 0);
    });
    const bestPair = Object.entries(pairMap).sort((a,b) => b[1] - a[1])[0];
    const bestStrategy = Object.entries(strategyMap).sort((a,b) => b[1] - a[1])[0];

    let winStreak = 0, lossStreak = 0, bestWinStreak = 0, worstLossStreak = 0;
    [...closed].sort((a,b) => a.createdAt-b.createdAt).forEach((t) => {
      if (t.status === "Win") { winStreak++; lossStreak = 0; bestWinStreak = Math.max(bestWinStreak, winStreak); }
      else if (t.status === "Loss") { lossStreak++; winStreak = 0; worstLossStreak = Math.max(worstLossStreak, lossStreak); }
      else { winStreak = 0; lossStreak = 0; }
    });

    return { closed, wins, losses, be, pnl, winRate, avgRisk, profitFactor, expectancy, rr, largestWin, largestLoss, bestPair, bestStrategy, bestWinStreak, worstLossStreak };
  }, [trades]);

  const monthly = useMemo(() => {
    const map: Record<string, number> = {};
    trades.forEach((t) => { const key = t.date.slice(0,7); map[key] = (map[key] || 0) + Number(t.pnl || 0); });
    return Object.entries(map).sort((a,b) => a[0].localeCompare(b[0])).slice(-6);
  }, [trades]);

  if (loading) return <div className="page-loading">Loading dashboard...</div>;

  return <div className="page dashboard-page">
    <div className="page-heading">
      <div><span className="eyebrow">PERFORMANCE OVERVIEW</span><h1>Trading Dashboard</h1><p>Live performance snapshot, risk discipline and execution quality.</p></div>
      <div className={`sync-badge ${storageMode}`}><span/>{storageMode === "cloud" ? "Cloud Sync" : storageMode === "local" ? "Local Backup" : "Checking Sync"}</div>
    </div>

    <div className="stats-grid">
      <StatCard label="Total Trades" value={String(trades.length)} hint={`${stats.closed.length} closed`} />
      <StatCard label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} tone={stats.winRate >= 50 ? "good" : "bad"} hint={`${stats.wins.length}W / ${stats.losses.length}L / ${stats.be.length}BE`} />
      <StatCard label="Net Profit" value={`$${stats.pnl.toFixed(2)}`} tone={stats.pnl >= 0 ? "good" : "bad"} hint={`Expectancy $${stats.expectancy.toFixed(2)}`} />
      <StatCard label="Profit Factor" value={stats.profitFactor.toFixed(2)} tone={stats.profitFactor >= 1 ? "good" : "bad"} hint="Gross profit ÷ gross loss" />
      <StatCard label="Average Risk" value={`${stats.avgRisk.toFixed(2)}%`} tone={stats.avgRisk <= 2 ? "good" : "bad"} hint={`Avg planned R:R ${stats.rr.toFixed(2)}`} />
      <StatCard label="Best Pair" value={stats.bestPair?.[0] || "—"} tone="accent" hint={stats.bestPair ? `$${stats.bestPair[1].toFixed(2)}` : "No data"} />
      <StatCard label="Top Strategy" value={stats.bestStrategy?.[0] || "—"} tone="accent" hint={stats.bestStrategy ? `$${stats.bestStrategy[1].toFixed(2)}` : "No data"} />
      <StatCard label="Best / Worst Streak" value={`${stats.bestWinStreak} / ${stats.worstLossStreak}`} hint="Wins / losses" />
    </div>

    <div className="dashboard-grid">
      <section className="panel span-2">
        <div className="panel-head"><div><span className="eyebrow">ACCOUNT CURVE</span><h2>Equity Curve</h2></div><div className="panel-kpi"><span>Largest Win</span><strong className="good-text">${stats.largestWin.toFixed(2)}</strong><span>Largest Loss</span><strong className="bad-text">${stats.largestLoss.toFixed(2)}</strong></div></div>
        <EquityChart trades={trades} />
      </section>

      <section className="panel">
        <div className="panel-head"><div><span className="eyebrow">RESULT MIX</span><h2>Win / Loss</h2></div></div>
        <div className="result-bars">
          {[["Wins", stats.wins.length, "win"],["Losses", stats.losses.length, "loss"],["Break Even", stats.be.length, "be"]].map(([name, value, cls]) => {
            const pct = stats.closed.length ? Number(value) / stats.closed.length * 100 : 0;
            return <div key={String(name)} className="result-row"><div><span>{name}</span><strong>{value} ({pct.toFixed(1)}%)</strong></div><div className="progress"><span className={String(cls)} style={{width: `${pct}%`}}/></div></div>;
          })}
        </div>
      </section>

      <section className="panel span-3">
        <div className="panel-head"><div><span className="eyebrow">6-MONTH VIEW</span><h2>Monthly Profit</h2></div></div>
        {monthly.length ? <div className="monthly-bars">{monthly.map(([month, value]) => {
          const max = Math.max(1, ...monthly.map(([,v]) => Math.abs(v)));
          return <div className="month-col" key={month}><div className="month-value">${value.toFixed(0)}</div><div className="month-track"><span className={value >= 0 ? "positive" : "negative"} style={{height: `${Math.max(8, Math.abs(value)/max*100)}%`}}/></div><small>{month}</small></div>;
        })}</div> : <div className="empty-chart">No monthly data yet.</div>}
      </section>
    </div>

    <section className="panel table-panel">
      <div className="panel-head"><div><span className="eyebrow">LATEST ACTIVITY</span><h2>Recent Trades</h2></div></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Date</th><th>Pair</th><th>Direction</th><th>Strategy</th><th>Status</th><th>Risk</th><th>Quality</th><th>P/L</th></tr></thead><tbody>
        {trades.slice(0,8).map((t) => <tr key={t.id}><td>{t.date}</td><td><strong>{t.pair}</strong></td><td><span className={`direction ${t.direction.toLowerCase()}`}>{t.direction}</span></td><td>{t.strategy}</td><td><span className={`status ${t.status.toLowerCase()}`}>{t.status === "BE" ? "Break Even" : t.status}</span></td><td>{t.riskPercent}%</td><td>{t.qualityScore}/100</td><td className={Number(t.pnl) >= 0 ? "good-text" : "bad-text"}><strong>${Number(t.pnl).toFixed(2)}</strong></td></tr>)}
        {!trades.length && <tr><td colSpan={8} className="empty-cell">No trades yet. Add your first trade from Trading Journal.</td></tr>}
      </tbody></table></div>
    </section>
  </div>;
}
