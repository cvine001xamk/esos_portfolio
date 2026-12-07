export interface PortfolioHolding {
  symbol: string;
  name: string;
  quantity: number;
  currency: "EUR";
}

export interface HoldingAllocation {
  symbol: string;
  name: string;
  /** Latest share price in quote currency. */
  price: number | null;
  currency: string;
  /** Percentage of total portfolio (0–100). Null if price data is missing or stale. */
  allocationPercent: number | null;
  /** Daily percentage change (e.g. 1.25 for +1.25%). Null if unavailable. */
  dailyChangePercent: number | null;
  /** 1-year percentage change. Null if unavailable. */
  yearlyChangePercent: number | null;
  /** Pre-normalized SVG polyline points for 1-month sparkline. */
  sparklinePoints?: string;
  /** 1-month percentage change. Null if unavailable. */
  monthlyChangePercent?: number | null;
  /** True when the holding could not be priced reliably. */
  hasMissingPrice: boolean;
}

export interface PortfolioAllocationSummary {
  holdings: HoldingAllocation[];
  hasIncompleteData: boolean;
  isCachedOrDelayed: boolean;
}
