import { useMemo, useState } from "react";

export default function RiskCalculator() {
  const [balance, setBalance] = useState("10000");
  const [risk, setRisk] = useState("1");
  const [entry, setEntry] = useState("");
  const [stop, setStop] = useState("");
  const [target, setTarget] = useState("");

  const result = useMemo(() => {
    const b = Number(balance || 0), r = Number(risk || 0), e = Number(entry || 0), s = Number(stop || 0), t = Number(target || 0);
    const riskAmount = b * r / 100;
    const slDistance = Math.abs(e - s);
    const rewardDistance = Math.abs(t - e);
    const rr = slDistance > 0 ? rewardDistance / slDistance : 0;
    const targetProfit = riskAmount * rr;
    const afterLoss = b - riskAmount;
    const afterWin = b + targetProfit;
    return { riskAmount, slDistance, rr, targetProfit, afterLoss, afterWin };
  }, [balance, risk, entry, stop, target]);

  return <div className="page">
    <div className="page-heading"><div><span className="eyebrow">CAPITAL PROTECTION</span><h1>Risk Calculator</h1><p>Know the dollar risk, planned reward and account impact before entering a trade.</p></div></div>
    <div className="calculator-layout">
      <section className="panel calculator-form">
        <div className="form-section-title">Account & Risk</div>
        <div className="form-grid two">
          <label>Account Balance ($)<input inputMode="decimal" value={balance} onChange={(e) => setBalance(e.target.value)} /></label>
          <label>Risk Per Trade (%)<input inputMode="decimal" value={risk} onChange={(e) => setRisk(e.target.value)} /></label>
        </div>
        <div className="form-section-title">Trade Plan</div>
        <div className="form-grid three">
          <label>Entry Price<input inputMode="decimal" value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="1.08500" /></label>
          <label>Stop Loss<input inputMode="decimal" value={stop} onChange={(e) => setStop(e.target.value)} placeholder="1.08000" /></label>
          <label>Take Profit<input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="1.09500" /></label>
        </div>
        <div className="risk-warning">Rule: keep normal trade risk at 0.25%–2%. Increase only if your written plan allows it.</div>
      </section>
      <section className="calculator-results">
        <div className="calc-hero"><span>Maximum Risk</span><strong>${result.riskAmount.toFixed(2)}</strong><small>{risk || 0}% of ${Number(balance || 0).toFixed(2)}</small></div>
        <div className="calc-grid"><div><span>Planned R:R</span><strong>{result.rr.toFixed(2)}R</strong></div><div><span>Target Profit</span><strong className="good-text">${result.targetProfit.toFixed(2)}</strong></div><div><span>Balance After Loss</span><strong className="bad-text">${result.afterLoss.toFixed(2)}</strong></div><div><span>Balance After Win</span><strong className="good-text">${result.afterWin.toFixed(2)}</strong></div></div>
        <div className="discipline-card"><h3>Pre-Trade Risk Check</h3><ul><li>{Number(risk) <= 2 ? "✓ Risk is inside the normal limit" : "⚠ Risk is above 2%"}</li><li>{result.rr >= 1.5 ? "✓ R:R is 1.5 or higher" : "⚠ Planned R:R is below 1.5"}</li><li>{result.slDistance > 0 ? "✓ Stop-loss distance is defined" : "⚠ Add entry and stop loss"}</li></ul></div>
      </section>
    </div>
  </div>;
}
