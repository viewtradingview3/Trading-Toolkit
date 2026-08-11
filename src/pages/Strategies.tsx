import { useMemo, useState } from "react";
import { Strategy } from "../types";
import { useTradeStore } from "../hooks/useTradeStore";

const KEY = "trading-toolkit:strategies";
const defaults: Strategy[] = [
  { id: "fib", name: "Fibonacci Pullback", market: "Forex / Gold", timeframe: "M15-H1", rules: "Trend confirmed → impulse leg → 50-61.8% retracement → confirmation candle → minimum 1:2 R:R.", riskLimit: 1, active: true },
  { id: "breakout", name: "Breakout Retest", market: "Forex / Indices", timeframe: "M15-H4", rules: "Clear level → strong close outside → retest → rejection/confirmation → stop beyond structure.", riskLimit: 1, active: true },
];

function load(): Strategy[] { try { const x = JSON.parse(localStorage.getItem(KEY) || "null"); return Array.isArray(x) ? x : defaults; } catch { return defaults; } }

export default function Strategies() {
  const { trades } = useTradeStore();
  const [items, setItems] = useState<Strategy[]>(load);
  const [form, setForm] = useState({ name: "", market: "Forex", timeframe: "M15", rules: "", riskLimit: "1" });

  function save(next: Strategy[]) { setItems(next); localStorage.setItem(KEY, JSON.stringify(next)); }
  function add() {
    if (!form.name.trim() || !form.rules.trim()) return alert("Please enter a strategy name and rules.");
    save([{ id: String(Date.now()), name: form.name.trim(), market: form.market, timeframe: form.timeframe, rules: form.rules.trim(), riskLimit: Number(form.riskLimit || 1), active: true }, ...items]);
    setForm({ name: "", market: "Forex", timeframe: "M15", rules: "", riskLimit: "1" });
  }

  const performance = useMemo(() => {
    const map: Record<string, {trades:number;pnl:number;wins:number}> = {};
    trades.forEach((t) => { if(!map[t.strategy]) map[t.strategy]={trades:0,pnl:0,wins:0}; map[t.strategy].trades++; map[t.strategy].pnl += Number(t.pnl||0); if(t.status==="Win") map[t.strategy].wins++; });
    return map;
  }, [trades]);

  return <div className="page">
    <div className="page-heading"><div><span className="eyebrow">SYSTEMIZE YOUR EDGE</span><h1>Strategy Lab</h1><p>Document exact setup rules and compare them with real journal performance.</p></div></div>
    <div className="strategy-layout">
      <section className="panel strategy-builder"><div className="panel-head"><div><span className="eyebrow">NEW PLAYBOOK</span><h2>Add Strategy</h2></div></div>
        <div className="form-grid two"><label>Strategy Name<input value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} placeholder="London Breakout" /></label><label>Market<input value={form.market} onChange={(e)=>setForm({...form,market:e.target.value})} /></label><label>Timeframe<input value={form.timeframe} onChange={(e)=>setForm({...form,timeframe:e.target.value})} /></label><label>Max Risk %<input inputMode="decimal" value={form.riskLimit} onChange={(e)=>setForm({...form,riskLimit:e.target.value})} /></label></div>
        <label className="notes-field">Entry & Management Rules<textarea rows={7} value={form.rules} onChange={(e)=>setForm({...form,rules:e.target.value})} placeholder="Write exact entry conditions, invalidation, stop placement, management and exit rules..." /></label>
        <button className="btn primary" onClick={add}>+ Save Strategy</button>
      </section>

      <section className="strategy-list">{items.map((s) => { const p = performance[s.name] || {trades:0,pnl:0,wins:0}; const wr=p.trades?p.wins/p.trades*100:0; return <article className={`strategy-card ${s.active ? "" : "inactive"}`} key={s.id}><div className="strategy-head"><div><span className="eyebrow">{s.market} • {s.timeframe}</span><h2>{s.name}</h2></div><button className={`toggle ${s.active ? "on" : ""}`} onClick={()=>save(items.map((x)=>x.id===s.id?{...x,active:!x.active}:x))}><span/></button></div><p className="strategy-rules">{s.rules}</p><div className="strategy-metrics"><div><span>Max Risk</span><strong>{s.riskLimit}%</strong></div><div><span>Journal Trades</span><strong>{p.trades}</strong></div><div><span>Win Rate</span><strong>{wr.toFixed(1)}%</strong></div><div><span>P/L</span><strong className={p.pnl>=0?"good-text":"bad-text"}>${p.pnl.toFixed(2)}</strong></div></div><button className="text-btn danger-text" onClick={()=>window.confirm("Delete strategy?")&&save(items.filter((x)=>x.id!==s.id))}>Delete strategy</button></article>; })}</section>
    </div>
  </div>;
}
