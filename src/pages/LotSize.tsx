import { useMemo, useState } from "react";

const pipValues: Record<string, number> = { "Forex Standard": 10, "Gold / XAUUSD": 10, "Indices / CFD": 1, "Crypto": 1 };

export default function LotSize() {
  const [balance, setBalance] = useState("10000");
  const [risk, setRisk] = useState("1");
  const [stopPips, setStopPips] = useState("20");
  const [market, setMarket] = useState("Forex Standard");
  const [customPip, setCustomPip] = useState("");

  const result = useMemo(() => {
    const riskAmount = Number(balance || 0) * Number(risk || 0) / 100;
    const pips = Math.max(0, Number(stopPips || 0));
    const pipValue = customPip ? Number(customPip) : pipValues[market];
    const lots = pips > 0 && pipValue > 0 ? riskAmount / (pips * pipValue) : 0;
    return { riskAmount, pipValue, lots };
  }, [balance, risk, stopPips, market, customPip]);

  return <div className="page">
    <div className="page-heading"><div><span className="eyebrow">POSITION SIZING</span><h1>Lot Size Calculator</h1><p>Calculate a consistent position size from account risk and stop-loss distance.</p></div></div>
    <div className="calculator-layout">
      <section className="panel calculator-form">
        <div className="form-grid two">
          <label>Account Balance ($)<input value={balance} onChange={(e) => setBalance(e.target.value)} inputMode="decimal" /></label>
          <label>Risk (%)<input value={risk} onChange={(e) => setRisk(e.target.value)} inputMode="decimal" /></label>
          <label>Market<select value={market} onChange={(e) => setMarket(e.target.value)}>{Object.keys(pipValues).map((x) => <option key={x}>{x}</option>)}</select></label>
          <label>Stop Loss (pips / points)<input value={stopPips} onChange={(e) => setStopPips(e.target.value)} inputMode="decimal" /></label>
          <label>Custom $ per pip / point<input value={customPip} onChange={(e) => setCustomPip(e.target.value)} inputMode="decimal" placeholder={`Default ${pipValues[market]}`} /></label>
        </div>
        <div className="info-box">For instruments with different contract specifications, enter the custom dollar value per pip/point. Always verify the final lot size in your broker's contract specification.</div>
      </section>
      <section className="calculator-results">
        <div className="calc-hero"><span>Suggested Lot Size</span><strong>{result.lots.toFixed(2)}</strong><small>Based on ${result.riskAmount.toFixed(2)} maximum risk</small></div>
        <div className="calc-grid"><div><span>Risk Amount</span><strong>${result.riskAmount.toFixed(2)}</strong></div><div><span>$ / Pip</span><strong>${result.pipValue.toFixed(2)}</strong></div><div><span>Stop Distance</span><strong>{Number(stopPips || 0).toFixed(1)}</strong></div><div><span>Risk %</span><strong>{Number(risk || 0).toFixed(2)}%</strong></div></div>
      </section>
    </div>
  </div>;
}
