import { useMemo, useState } from "react";

const DEFAULTS = [
  "I checked high-impact news",
  "Market structure is clear",
  "Setup matches my written strategy",
  "Entry has confirmation",
  "Stop loss is at logical invalidation",
  "Risk is within my daily rules",
  "Planned reward is worth the risk",
  "I am calm — no FOMO or revenge",
];
const KEY = "trading-toolkit:daily-plan";

export default function TradingPlan() {
  const today = new Date().toISOString().slice(0,10);
  const [checked, setChecked] = useState<string[]>(() => { try { const x=JSON.parse(localStorage.getItem(KEY)||"{}"); return x.date===today?x.checked:[]; } catch { return []; } });
  const [bias, setBias] = useState(() => localStorage.getItem("trading-toolkit:daily-bias") || "");
  const [maxTrades, setMaxTrades] = useState(() => localStorage.getItem("trading-toolkit:max-trades") || "3");
  const [maxLoss, setMaxLoss] = useState(() => localStorage.getItem("trading-toolkit:max-daily-loss") || "2");
  const progress = useMemo(() => checked.length / DEFAULTS.length * 100, [checked]);

  function toggle(item:string){ const next=checked.includes(item)?checked.filter((x)=>x!==item):[...checked,item]; setChecked(next); localStorage.setItem(KEY,JSON.stringify({date:today,checked:next})); }
  function saveRules(){ localStorage.setItem("trading-toolkit:daily-bias",bias); localStorage.setItem("trading-toolkit:max-trades",maxTrades); localStorage.setItem("trading-toolkit:max-daily-loss",maxLoss); alert("Daily plan saved."); }

  return <div className="page">
    <div className="page-heading"><div><span className="eyebrow">DISCIPLINE BEFORE EXECUTION</span><h1>Trading Plan</h1><p>Use this page before every session. The goal is to prevent emotional and off-plan trades.</p></div></div>
    <div className="plan-grid">
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">TODAY • {today}</span><h2>Pre-Trade Checklist</h2></div><strong className={progress===100?"good-text":""}>{progress.toFixed(0)}%</strong></div>
        <div className="score-track"><span style={{width:`${progress}%`}}/></div>
        <div className="plan-checks">{DEFAULTS.map((item)=><label key={item} className={checked.includes(item)?"done":""}><input type="checkbox" checked={checked.includes(item)} onChange={()=>toggle(item)}/><span>{item}</span></label>)}</div>
        {progress === 100 && <div className="ready-banner">✓ Checklist complete. You are ready to execute only valid setups.</div>}
      </section>
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">SESSION LIMITS</span><h2>Daily Guardrails</h2></div></div>
        <label className="notes-field">Market Bias / Key Levels<textarea rows={7} value={bias} onChange={(e)=>setBias(e.target.value)} placeholder="Bullish above..., bearish below..., avoid trading during..." /></label>
        <div className="form-grid two"><label>Max Trades<input value={maxTrades} onChange={(e)=>setMaxTrades(e.target.value)} inputMode="numeric" /></label><label>Max Daily Loss (%)<input value={maxLoss} onChange={(e)=>setMaxLoss(e.target.value)} inputMode="decimal" /></label></div>
        <button className="btn primary" onClick={saveRules}>Save Daily Rules</button>
        <div className="stop-card"><strong>Daily Stop Rule</strong><p>If you hit the maximum daily loss or break two discipline rules, stop trading and review the journal.</p></div>
      </section>
    </div>
  </div>;
}
