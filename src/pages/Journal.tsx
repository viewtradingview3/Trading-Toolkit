import { ChangeEvent, useMemo, useRef, useState } from "react";
import TradeModal from "../components/TradeModal";
import { useTradeStore } from "../hooks/useTradeStore";
import { Trade } from "../types";
import { exportTradesCsv, normalizeTrade, tradeRR } from "../utils/trades";

export default function Journal() {
  const { trades, loading, storageMode, upsert, remove, replaceAll } = useTradeStore();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Trade | undefined>();
  const [selected, setSelected] = useState<Trade | undefined>();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [direction, setDirection] = useState("");
  const [strategy, setStrategy] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  const strategyOptions = useMemo(() => Array.from(new Set(trades.map((t) => t.strategy))).sort(), [trades]);
  const filtered = useMemo(() => trades.filter((t) => {
    const q = search.trim().toLowerCase();
    return (!q || t.pair.toLowerCase().includes(q) || t.strategy.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q)) &&
      (!status || t.status === status) && (!direction || t.direction === direction) && (!strategy || t.strategy === strategy) &&
      (!from || t.date >= from) && (!to || t.date <= to);
  }), [trades, search, status, direction, strategy, from, to]);

  const summary = useMemo(() => {
    const wins = filtered.filter((t) => t.status === "Win").length;
    const losses = filtered.filter((t) => t.status === "Loss").length;
    const pnl = filtered.reduce((s,t) => s + Number(t.pnl || 0), 0);
    const avgQuality = filtered.length ? filtered.reduce((s,t) => s + t.qualityScore, 0) / filtered.length : 0;
    return { wins, losses, pnl, avgQuality };
  }, [filtered]);

  async function confirmDelete(trade: Trade) {
    if (!window.confirm(`Delete ${trade.pair} trade from ${trade.date}?`)) return;
    await remove(trade.id);
    if (selected?.id === trade.id) setSelected(undefined);
  }

  async function importJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      const list = Array.isArray(raw) ? raw : raw.trades;
      if (!Array.isArray(list)) throw new Error();
      const normalized = list.map(normalizeTrade);
      if (!window.confirm(`Import ${normalized.length} trades? Existing trades with same IDs will be replaced.`)) return;
      const merged = [...normalized, ...trades.filter((t) => !normalized.some((n) => n.id === t.id))];
      await replaceAll(merged);
      alert("Backup imported successfully.");
    } catch { alert("Invalid Trading Toolkit backup file."); }
    event.target.value = "";
  }

  function resetFilters() { setSearch(""); setStatus(""); setDirection(""); setStrategy(""); setFrom(""); setTo(""); }

  return <div className="page journal-page">
    <div className="page-heading">
      <div><span className="eyebrow">RECORD • REVIEW • IMPROVE</span><h1>Trading Journal</h1><p>Filter trades, review execution, mistakes, psychology and screenshots.</p></div>
      <div className="heading-actions"><div className={`sync-badge ${storageMode}`}><span/>{storageMode === "cloud" ? "Cloud Sync" : "Local Backup"}</div><button className="btn primary" onClick={() => { setEditing(undefined); setShowModal(true); }}>+ Add Trade</button></div>
    </div>

    <div className="journal-summary">
      <div><span>Filtered Trades</span><strong>{filtered.length}</strong></div>
      <div><span>Wins / Losses</span><strong>{summary.wins} / {summary.losses}</strong></div>
      <div><span>Net P/L</span><strong className={summary.pnl >= 0 ? "good-text" : "bad-text"}>${summary.pnl.toFixed(2)}</strong></div>
      <div><span>Avg Quality</span><strong>{summary.avgQuality.toFixed(0)}/100</strong></div>
    </div>

    <section className="filter-panel panel">
      <div className="filter-grid">
        <label>Search<input placeholder="Pair, strategy or notes" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <label>Status<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All Status</option><option>Win</option><option>Loss</option><option value="BE">Break Even</option><option>Open</option></select></label>
        <label>Direction<select value={direction} onChange={(e) => setDirection(e.target.value)}><option value="">Buy & Sell</option><option>Buy</option><option>Sell</option></select></label>
        <label>Strategy<select value={strategy} onChange={(e) => setStrategy(e.target.value)}><option value="">All Strategies</option>{strategyOptions.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <div className="filter-actions"><button className="btn dark" onClick={resetFilters}>Reset</button><button className="btn secondary" onClick={() => exportTradesCsv(filtered)}>Export Excel/CSV</button><input ref={importRef} type="file" accept="application/json" hidden onChange={importJson}/><button className="btn secondary" onClick={() => importRef.current?.click()}>Import Backup</button></div>
    </section>

    <section className="panel table-panel">
      <div className="tabs-line"><button className="tab active">All Trades <span>{filtered.length}</span></button><button className="tab" onClick={() => setStatus("Win")}>Wins</button><button className="tab" onClick={() => setStatus("Loss")}>Losses</button></div>
      <div className="table-scroll"><table className="data-table journal-table"><thead><tr><th>Date</th><th>Pair</th><th>Type</th><th>Strategy</th><th>Session</th><th>Status</th><th>R:R</th><th>Quality</th><th>P/L</th><th>Action</th></tr></thead><tbody>
        {filtered.map((t) => <tr key={t.id}><td>{t.date}</td><td><strong>{t.pair}</strong><small>{t.timeframe}</small></td><td><span className={`direction ${t.direction.toLowerCase()}`}>{t.direction}</span></td><td>{t.strategy}<small>{t.tag || "—"}</small></td><td>{t.session}</td><td><span className={`status ${t.status.toLowerCase()}`}>{t.status === "BE" ? "Break Even" : t.status}</span></td><td>{tradeRR(t).toFixed(2)}</td><td><span className={`quality-badge q${Math.floor(t.qualityScore/20)}`}>{t.qualityScore}</span></td><td className={Number(t.pnl) >= 0 ? "good-text" : "bad-text"}><strong>${Number(t.pnl).toFixed(2)}</strong></td><td><div className="row-actions"><button title="View" onClick={() => setSelected(t)}>◉</button><button title="Edit" onClick={() => { setEditing(t); setShowModal(true); }}>✎</button><button title="Delete" className="danger" onClick={() => confirmDelete(t)}>×</button></div></td></tr>)}
        {!loading && !filtered.length && <tr><td colSpan={10} className="empty-cell">No matching trades. Add a trade or reset filters.</td></tr>}
        {loading && <tr><td colSpan={10} className="empty-cell">Loading trades...</td></tr>}
      </tbody></table></div>
      <div className="table-footer"><span>Showing <strong>{filtered.length}</strong> of <strong>{trades.length}</strong> trades</span><span>Cloud/local backup is automatic</span></div>
    </section>

    {selected && <div className="detail-drawer-backdrop" onClick={() => setSelected(undefined)}><aside className="detail-drawer" onClick={(e) => e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">TRADE REVIEW</span><h2>{selected.pair} • {selected.direction}</h2></div><button onClick={() => setSelected(undefined)}>×</button></div>
      <div className="detail-kpis"><div><span>Status</span><strong>{selected.status}</strong></div><div><span>P/L</span><strong className={Number(selected.pnl) >= 0 ? "good-text" : "bad-text"}>${Number(selected.pnl).toFixed(2)}</strong></div><div><span>Quality</span><strong>{selected.qualityScore}/100</strong></div><div><span>R:R</span><strong>{tradeRR(selected).toFixed(2)}</strong></div></div>
      <div className="detail-list">{[["Date", selected.date],["Session", selected.session],["Timeframe", selected.timeframe],["Strategy", selected.strategy],["Tag", selected.tag || "—"],["Entry", selected.entry],["Stop Loss", selected.stopLoss],["Take Profit", selected.takeProfit],["Lot Size", selected.lotSize],["Risk", `${selected.riskPercent}%`],["Psychology", selected.psychology],["Followed Plan", selected.followedPlan ? "Yes" : "No"]].map(([a,b]) => <div key={a}><span>{a}</span><strong>{b}</strong></div>)}</div>
      <div className="review-block"><h3>Mistakes</h3>{selected.mistakes.length ? <div className="tag-wrap">{selected.mistakes.map((m) => <span className="bad-tag" key={m}>{m}</span>)}</div> : <p>No mistakes recorded.</p>}</div>
      <div className="review-block"><h3>Notes</h3><p>{selected.notes || "No notes added."}</p></div>
      {selected.screenshot && <div className="review-block"><h3>Screenshot</h3><img className="review-shot" src={selected.screenshot} alt="Trade screenshot" /></div>}
      <div className="drawer-actions"><button className="btn secondary" onClick={() => { setEditing(selected); setSelected(undefined); setShowModal(true); }}>Edit Trade</button></div>
    </aside></div>}

    {showModal && <TradeModal trade={editing} onClose={() => { setShowModal(false); setEditing(undefined); }} onSave={upsert} />}
  </div>;
}
