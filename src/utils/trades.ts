import { Trade } from "../types";

export const MISTAKES = [
  "FOMO Trade",
  "Revenge Trade",
  "Early Entry",
  "Late Entry",
  "Over Risk",
  "News Trade",
  "No Confirmation",
  "Moved Stop Loss",
  "Closed Too Early",
];

export const STRATEGIES = [
  "Fibonacci",
  "EMA Pullback",
  "Breakout",
  "SMC",
  "Supply & Demand",
  "Scalping",
  "Price Action",
  "Custom",
];

export const PSYCHOLOGY = [
  "Confident",
  "Calm",
  "Fear",
  "FOMO",
  "Revenge",
  "Hesitation",
  "Greedy",
  "Tired",
];

export const SESSIONS = ["London", "New York", "Asia", "Overlap", "Other"];
export const TIMEFRAMES = ["M1", "M5", "M15", "M30", "H1", "H4", "D1"];

export function calculateQualityScore(mistakes: string[], followedPlan: boolean) {
  const mistakePenalty = mistakes.length * 8;
  const planBonus = followedPlan ? 12 : 0;
  return Math.max(0, Math.min(100, 88 + planBonus - mistakePenalty));
}

export function normalizePnl(status: Trade["status"], value: string) {
  const n = Math.abs(Number(value || 0));
  if (status === "Loss") return String(-n);
  if (status === "BE") return "0";
  return String(n);
}

export function normalizeTrade(raw: any): Trade {
  const id = String(raw.id || raw.createdAt || Date.now());
  const status = raw.status === "BE" || raw.status === "Loss" || raw.status === "Open" ? raw.status : "Win";
  const mistakes = Array.isArray(raw.mistakes) ? raw.mistakes : [];
  const followedPlan = typeof raw.followedPlan === "boolean" ? raw.followedPlan : mistakes.length === 0;
  return {
    id,
    createdAt: Number(raw.createdAt || raw.id || Date.now()),
    date: raw.date || new Date().toISOString().slice(0, 10),
    pair: String(raw.pair || "").toUpperCase(),
    direction: raw.direction || raw.type || "Buy",
    session: raw.session || "London",
    timeframe: raw.timeframe || "M15",
    entry: String(raw.entry || ""),
    stopLoss: String(raw.stopLoss || ""),
    takeProfit: String(raw.takeProfit || ""),
    lotSize: String(raw.lotSize || ""),
    riskPercent: String(raw.riskPercent || raw.risk || ""),
    status,
    pnl: normalizePnl(status, String(raw.pnl ?? raw.profit ?? "0")),
    strategy: raw.strategy || "Fibonacci",
    tag: raw.tag || "",
    psychology: raw.psychology || "Confident",
    notes: raw.notes || "",
    screenshot: raw.screenshot || "",
    mistakes,
    followedPlan,
    qualityScore: Number(raw.qualityScore || calculateQualityScore(mistakes, followedPlan)),
  };
}

export function tradeRR(trade: Trade) {
  const entry = Number(trade.entry);
  const sl = Number(trade.stopLoss);
  const tp = Number(trade.takeProfit);
  const risk = Math.abs(entry - sl);
  const reward = Math.abs(tp - entry);
  return risk > 0 ? reward / risk : 0;
}

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportTradesCsv(trades: Trade[]) {
  const columns = [
    "Date", "Pair", "Direction", "Session", "Timeframe", "Entry", "SL", "TP",
    "Lot Size", "Risk %", "Status", "PnL", "Strategy", "Tag", "Psychology",
    "Quality Score", "Followed Plan", "Mistakes", "Notes"
  ];
  const escape = (value: any) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const rows = trades.map((t) => [
    t.date, t.pair, t.direction, t.session, t.timeframe, t.entry, t.stopLoss,
    t.takeProfit, t.lotSize, t.riskPercent, t.status, t.pnl, t.strategy, t.tag,
    t.psychology, t.qualityScore, t.followedPlan ? "Yes" : "No", t.mistakes.join(" | "), t.notes
  ].map(escape).join(","));
  downloadFile(`trading-journal-${new Date().toISOString().slice(0, 10)}.csv`, [columns.map(escape).join(","), ...rows].join("\n"), "text/csv;charset=utf-8");
}

export async function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const max = 1280;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Image processing failed"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
