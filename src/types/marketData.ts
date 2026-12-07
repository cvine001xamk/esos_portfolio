export type DataClassification = "live" | "delayed" | "previous-close" | "cached" | "illustrative";

export type MarketStatus = "open" | "closed" | "unavailable";

export interface StockQuote {
  symbol: string;
  /** Latest share price in quote currency. */
  price: number | null;
  dailyChangePercent: number | null;
  yearlyChangePercent: number | null;
  sparklinePoints?: string;
  monthlyChangePercent?: number | null;
  currency: string;
  timestamp: string;
  classification: DataClassification;
  error?: string;
}

export interface MarketBenchmark {
  symbol: string;
  label: string;
  price: number | null;
  dailyChangePercent: number | null;
  /** Currency code (e.g. "EUR", "USD") for commodities/crypto, or null for index points */
  currency: string | null;
}

export interface MarketDataResult {
  benchmarks: MarketBenchmark[];
  quotes: Record<string, StockQuote>;
  fetchedAt: string;
  classification: DataClassification;
  error?: string;
}
