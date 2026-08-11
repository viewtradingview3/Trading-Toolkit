import { ChangeEvent, useMemo, useState } from "react";
import { Trade, TradeDirection, TradeStatus } from "../types";
import { MISTAKES, PSYCHOLOGY, SESSIONS, STRATEGIES, TIMEFRAMES, calculateQualityScore, compressImage, normalizePnl } from "../utils/trades";

function defaultTrade(): Trade {
  const now = Date.now();
  return {
    id: String(now), createdAt: now, date: new Date().toISOString().slice(0,10), pair: "",
    direction: "Buy", session: "London", timeframe: "M15", entry: "", stopLoss: "", takeProfit: "",
    lotSize: "", riskPercent: "1", status: "Win", pnl: "", strategy: "Fibonacci", tag: "",
    psychology: "Confident", notes: "", screenshot: "", mistakes: [], followedPlan: true, qualityScore: 100,
  };
}

export default function TradeModal({ trade, onClose, onSave }: { trade?: Trade; onClose: () => void; onSave: (trade: Trade) => Promise<void> | void; }) {
  const [form, setForm] = useState<Trade>(() => trade ? { ...trade, mistakes: [...trade.mistakes] } : defaultTrade());
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);

  const score = useMemo(() => calculateQualityScore(form.mistakes, form.followedPlan), [form.mistakes, form.followedPlan]);

  function set<K extends keyof Trade>(key: K, value: Trade[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleMistake(item: string) {
    setForm((prev) => ({ ...prev, mistakes: prev.mistakes.includes(item) ? prev.mistakes.filter((m) => m !== item) : [...prev.mistakes, item] }));
  }

  async function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageBusy(true);
    try { set("screenshot", await compressImage(file)); }
    catch { alert("Unable to process the screenshot."); }
    finally { setImageBusy(false); }
  }

  async function submit() {
    if (!form.pair.trim() || !form.entry || !form.stopLoss || !form.takeProfit || !form.lotSize || !form.riskPercent) {
      alert("Please fill in Pair, Entry, Stop Loss, Take Profit, Lot Size and Risk.");
      return;
    }
    const finalTrade: Trade = {
      ...form,
      pair: form.pair.trim().toUpperCase(),
      pnl: normalizePnl(form.status, form.pnl || "0"),
      qualityScore: score,
    };
    setSaving(true);
    try { await onSave(finalTrade); onClose(); }
    finally { setSaving(false); }
  }

  return <div className="modal-backdrop" role="dialog" aria-modal="true">
    <div className="modal-card trade-modal">
      <div className="modal-head">
        <div><span className="eyebrow">TRADE RECORD</span><h2>{trade ? "Edit Trade" : "Add New Trade"}</h2></div>
        <button className="modal-close" onClick={onClose}>×</button>
      </div>

      <div className="quality-strip">
        <div><span>Trade Quality</span><strong className={score >= 80 ? "good-text" : score >= 60 ? "warn-text" : "bad-text"}>{score}/100</strong></div>
        <div className="score-track"><span style={{width: `${score}%`}} /></div>
      </div>

      <div className="form-section-title">Trade Information</div>
      <div className="form-grid four">
        <label>Date<input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} /></label>
        <label>Trading Pair<input placeholder="EURUSD / GOLD" value={form.pair} onChange={(e) => set("pair", e.target.value)} /></label>
        <label>Direction<select value={form.direction} onChange={(e) => set("direction", e.target.value as TradeDirection)}><option>Buy</option><option>Sell</option></select></label>
        <label>Status<select value={form.status} onChange={(e) => set("status", e.target.value as TradeStatus)}><option>Win</option><option>Loss</option><option value="BE">Break Even</option><option>Open</option></select></label>
        <label>Session<select value={form.session} onChange={(e) => set("session", e.target.value)}>{SESSIONS.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Timeframe<select value={form.timeframe} onChange={(e) => set("timeframe", e.target.value)}>{TIMEFRAMES.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Strategy<select value={form.strategy} onChange={(e) => set("strategy", e.target.value)}>{STRATEGIES.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Tag<input placeholder="A+, News, London..." value={form.tag} onChange={(e) => set("tag", e.target.value)} /></label>
      </div>

      <div className="form-section-title">Execution & Risk</div>
      <div className="form-grid six">
        <label>Entry<input inputMode="decimal" value={form.entry} onChange={(e) => set("entry", e.target.value)} /></label>
        <label>Stop Loss<input inputMode="decimal" value={form.stopLoss} onChange={(e) => set("stopLoss", e.target.value)} /></label>
        <label>Take Profit<input inputMode="decimal" value={form.takeProfit} onChange={(e) => set("takeProfit", e.target.value)} /></label>
        <label>Lot Size<input inputMode="decimal" value={form.lotSize} onChange={(e) => set("lotSize", e.target.value)} /></label>
        <label>Risk %<input inputMode="decimal" value={form.riskPercent} onChange={(e) => set("riskPercent", e.target.value)} /></label>
        <label>Profit / Loss ($)<input inputMode="decimal" value={form.pnl} onChange={(e) => set("pnl", e.target.value)} placeholder="100" /></label>
      </div>

      <div className="form-section-title">Psychology & Discipline</div>
      <div className="form-grid three">
        <label>Psychology<select value={form.psychology} onChange={(e) => set("psychology", e.target.value)}>{PSYCHOLOGY.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="check-field"><span>Followed Trading Plan</span><button type="button" className={`toggle ${form.followedPlan ? "on" : ""}`} onClick={() => set("followedPlan", !form.followedPlan)}><span/></button></label>
        <label>Screenshot<input type="file" accept="image/*" onChange={handleImage} />{imageBusy && <small>Compressing image...</small>}</label>
      </div>

      <div className="mistake-grid">
        {MISTAKES.map((item) => <label key={item} className={`mistake-chip ${form.mistakes.includes(item) ? "selected" : ""}`}><input type="checkbox" checked={form.mistakes.includes(item)} onChange={() => toggleMistake(item)} />{item}</label>)}
      </div>

      <label className="notes-field">Trade Notes<textarea rows={4} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Setup reason, confirmation, management, lesson..." /></label>

      {form.screenshot && <div className="shot-preview"><img src={form.screenshot} alt="Trade screenshot"/><button onClick={() => set("screenshot", "")}>Remove image</button></div>}

      <div className="modal-actions"><button className="btn secondary" onClick={onClose}>Cancel</button><button className="btn primary" disabled={saving} onClick={submit}>{saving ? "Saving..." : trade ? "Update Trade" : "Save Trade"}</button></div>
    </div>
  </div>;
}
