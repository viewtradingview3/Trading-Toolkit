import { useMemo, useState } from "react";
import { useTradeStore } from "../hooks/useTradeStore";
import { TradingGoal } from "../types";

const KEY = "trading-toolkit:goal";
const defaultGoal: TradingGoal = { startingBalance: 10000, targetBalance: 10800, maxDailyLoss: 500, maxOverallLoss: 1000, targetProfit: 800, deadline: "" };
function loadGoal(): TradingGoal { try { const x=JSON.parse(localStorage.getItem(KEY)||"null"); return x || defaultGoal; } catch { return defaultGoal; } }

export default function Goals() {
  const { trades } = useTradeStore();
  const [goal, setGoal] = useState<TradingGoal>(loadGoal);
  const pnl = useMemo(() => trades.reduce((s,t)=>s+Number(t.pnl||0),0), [trades]);
  const current = goal.startingBalance + pnl;
  const progress = goal.targetProfit > 0 ? Math.max(0, Math.min(100, pnl/goal.targetProfit*100)) : 0;
  const drawdown = Math.max(0, goal.startingBalance-current);

  function save(){ localStorage.setItem(KEY,JSON.stringify(goal)); alert("Goal saved."); }

  return <div className="page">
    <div className="page-heading"><div><span className="eyebrow">PROP FIRM / ACCOUNT TARGET</span><h1>Goals & Challenge Tracker</h1><p>Track profit target, drawdown limits and challenge progress from journal results.</p></div></div>
    <div className="goal-hero panel"><div><span className="eyebrow">CURRENT PROGRESS</span><h2>${current.toFixed(2)}</h2><p>Started at ${goal.startingBalance.toFixed(2)} • Journal P/L <strong className={pnl>=0?"good-text":"bad-text"}>${pnl.toFixed(2)}</strong></p></div><div className="goal-ring" style={{"--progress": `${progress*3.6}deg`} as any}><strong>{progress.toFixed(0)}%</strong><span>Target</span></div></div>
    <div className="goal-grid">
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">CHALLENGE SETTINGS</span><h2>Account Rules</h2></div></div>
        <div className="form-grid two"><label>Starting Balance ($)<input inputMode="decimal" value={goal.startingBalance} onChange={(e)=>setGoal({...goal,startingBalance:Number(e.target.value)})}/></label><label>Target Balance ($)<input inputMode="decimal" value={goal.targetBalance} onChange={(e)=>setGoal({...goal,targetBalance:Number(e.target.value)})}/></label><label>Profit Target ($)<input inputMode="decimal" value={goal.targetProfit} onChange={(e)=>setGoal({...goal,targetProfit:Number(e.target.value)})}/></label><label>Max Daily Loss ($)<input inputMode="decimal" value={goal.maxDailyLoss} onChange={(e)=>setGoal({...goal,maxDailyLoss:Number(e.target.value)})}/></label><label>Max Overall Loss ($)<input inputMode="decimal" value={goal.maxOverallLoss} onChange={(e)=>setGoal({...goal,maxOverallLoss:Number(e.target.value)})}/></label><label>Deadline<input type="date" value={goal.deadline} onChange={(e)=>setGoal({...goal,deadline:e.target.value})}/></label></div>
        <button className="btn primary" onClick={save}>Save Goal</button>
      </section>
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">RISK STATUS</span><h2>Challenge Health</h2></div></div>
        <div className="challenge-list"><div><span>Profit Progress</span><strong className={pnl>=0?"good-text":"bad-text"}>${pnl.toFixed(2)} / ${goal.targetProfit.toFixed(2)}</strong></div><div><span>Current Drawdown</span><strong className={drawdown>goal.maxOverallLoss*0.7?"bad-text":""}>${drawdown.toFixed(2)}</strong></div><div><span>Overall Loss Remaining</span><strong>${Math.max(0,goal.maxOverallLoss-drawdown).toFixed(2)}</strong></div><div><span>Target Remaining</span><strong>${Math.max(0,goal.targetProfit-pnl).toFixed(2)}</strong></div><div><span>Deadline</span><strong>{goal.deadline || "Not set"}</strong></div></div>
        <div className={`challenge-banner ${drawdown > goal.maxOverallLoss ? "danger" : pnl >= goal.targetProfit ? "success" : ""}`}>{drawdown > goal.maxOverallLoss ? "Drawdown limit exceeded — stop trading." : pnl >= goal.targetProfit ? "Profit target reached. Great discipline." : "Challenge active — protect the account first."}</div>
      </section>
    </div>
  </div>;
}
