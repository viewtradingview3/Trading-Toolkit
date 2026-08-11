export type TradeStatus = "Win" | "Loss" | "BE" | "Open";
export type TradeDirection = "Buy" | "Sell";

export type Trade = {
  id: string;
  createdAt: number;
  date: string;
  pair: string;
  direction: TradeDirection;
  session: string;
  timeframe: string;
  entry: string;
  stopLoss: string;
  takeProfit: string;
  lotSize: string;
  riskPercent: string;
  status: TradeStatus;
  pnl: string;
  strategy: string;
  tag: string;
  psychology: string;
  notes: string;
  screenshot: string;
  mistakes: string[];
  followedPlan: boolean;
  qualityScore: number;
};

export type Strategy = {
  id: string;
  name: string;
  market: string;
  timeframe: string;
  rules: string;
  riskLimit: number;
  active: boolean;
};

export type TradingGoal = {
  startingBalance: number;
  targetBalance: number;
  maxDailyLoss: number;
  maxOverallLoss: number;
  targetProfit: number;
  deadline: string;
};
