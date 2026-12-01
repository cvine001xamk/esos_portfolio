export type DataClassification = "live" | "delayed" | "previous-close" | "cached" | "illustrative";

export type MarketStatus = "open" | "closed" | "unavailable";

export interface StockQuote {
  symbol: string;
  /** Latest share price in quote currency. */
  price: number | null;
  dailyChangePercent: number | null;
  yearlyChangePercent: number | null;
  currency: string;
  timestamp: string;
  classification: DataClassification;
  error?: string;
}

export interface MarketIndexOverview {
  symbol: string;
  name: string;
  level: number | null;
  dailyChangePercent: number | null;
  status: MarketStatus;
  lastUpdated: string;
  classification: DataClassification;
  note?: string;
}

export interface MarketDataResult {
  index: MarketIndexOverview;
  quotes: Record<string, StockQuote>;
  fetchedAt: string;
  classification: DataClassification;
  error?: string;
}
