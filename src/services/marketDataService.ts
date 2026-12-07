import type {
  DataClassification,
  MarketBenchmark,
  MarketDataResult,
  StockQuote,
} from "@/types/marketData";
import type { PortfolioHolding } from "@/types/portfolio";

export interface MarketDataProvider {
  name: string;
  fetchMarketData(holdings: PortfolioHolding[]): Promise<MarketDataResult>;
}

interface YahooChartMeta {
  regularMarketPrice?: number;
  chartPreviousClose?: number;
  previousClose?: number;
  currency?: string;
  regularMarketTime?: number;
}

const YAHOO_BASE_URL = "https://query1.finance.yahoo.com/v8/finance/chart";
const REQUEST_TIMEOUT_MS = 5000;
const CACHE_TTL_MS =
  Number(process.env.MARKET_DATA_CACHE_TTL_SECONDS ?? 270) * 1000;
const YEARLY_BASE_TTL_MS = 6 * 60 * 60 * 1000;

let cachedResult: { data: MarketDataResult; cachedAt: number } | null = null;
const yearlyBaseCache = new Map<
  string,
  { price: number | null; cachedAt: number }
>();

const BENCHMARK_CONFIG: Array<{
  symbol: string;
  label: string;
  currency: string | null;
}> = [
  { symbol: "^OMXHPI", label: "OMXH", currency: null },
  { symbol: "^GDAXI", label: "DAX", currency: null },
  { symbol: "^GSPC", label: "S&P 500", currency: null },
  { symbol: "GC=F", label: "Gold", currency: "USD" },
  { symbol: "BTC-USD", label: "Bitcoin", currency: "USD" },
];

function toYahooSymbol(symbol: string): string {
  if (symbol.startsWith("^") || symbol.includes(".")) return symbol;
  return `${symbol}.HE`;
}

async function fetchYahooChartMeta(
  yahooSymbol: string,
  range: "1d" | "1y" = "1d",
  interval: "1d" | "1mo" = "1d",
): Promise<YahooChartMeta | null> {
  try {
    const url = `${YAHOO_BASE_URL}/${encodeURIComponent(yahooSymbol)}?interval=${interval}&range=${range}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      chart?: { result?: Array<{ meta?: YahooChartMeta }> };
    };
    return json?.chart?.result?.[0]?.meta ?? null;
  } catch {
    return null;
  }
}

async function getYearlyBasePrice(yahooSymbol: string): Promise<number | null> {
  const now = Date.now();
  const cached = yearlyBaseCache.get(yahooSymbol);
  if (cached && now - cached.cachedAt < YEARLY_BASE_TTL_MS) {
    return cached.price;
  }
  const meta = await fetchYahooChartMeta(yahooSymbol, "1y", "1mo");
  const basePrice =
    typeof meta?.chartPreviousClose === "number" &&
    Number.isFinite(meta.chartPreviousClose) &&
    meta.chartPreviousClose > 0
      ? meta.chartPreviousClose
      : null;
  yearlyBaseCache.set(yahooSymbol, { price: basePrice, cachedAt: now });
  return basePrice;
}

function computePercentChange(
  current: number | null,
  base: number | null,
): number | null {
  if (
    current === null ||
    base === null ||
    !Number.isFinite(current) ||
    !Number.isFinite(base) ||
    base <= 0
  ) {
    return null;
  }
  return ((current - base) / base) * 100;
}

class YahooFinanceMarketDataProvider implements MarketDataProvider {
  name = "Yahoo Finance (OMXH, ~15 min delayed)";

  async fetchMarketData(
    holdings: PortfolioHolding[],
  ): Promise<MarketDataResult> {
    const nowMs = Date.now();
    if (cachedResult && nowMs - cachedResult.cachedAt < CACHE_TTL_MS) {
      return cachedResult.data;
    }

    const nowIso = new Date(nowMs).toISOString();

    const [benchmarkMetas, holdingMetas, yearlyBases] = await Promise.all([
      Promise.all(BENCHMARK_CONFIG.map((b) => fetchYahooChartMeta(b.symbol))),
      Promise.all(
        holdings.map((h) => fetchYahooChartMeta(toYahooSymbol(h.symbol))),
      ),
      Promise.all(
        holdings.map((h) => getYearlyBasePrice(toYahooSymbol(h.symbol))),
      ),
    ]);

    const benchmarks: MarketBenchmark[] = BENCHMARK_CONFIG.map((cfg, idx) => {
      const meta = benchmarkMetas[idx];
      const price =
        typeof meta?.regularMarketPrice === "number" &&
        Number.isFinite(meta.regularMarketPrice)
          ? meta.regularMarketPrice
          : null;
      const prevClose =
        typeof meta?.chartPreviousClose === "number"
          ? meta.chartPreviousClose
          : typeof meta?.previousClose === "number"
            ? meta.previousClose
            : null;
      return {
        symbol: cfg.symbol,
        label: cfg.label,
        price,
        dailyChangePercent: computePercentChange(price, prevClose),
        currency: cfg.currency,
      };
    });

    const quotes: Record<string, StockQuote> = {};
    let validQuoteCount = 0;

    holdings.forEach((holding, idx) => {
      const meta = holdingMetas[idx];
      const yearBase = yearlyBases[idx];
      const price =
        typeof meta?.regularMarketPrice === "number" &&
        Number.isFinite(meta.regularMarketPrice)
          ? meta.regularMarketPrice
          : null;
      const prevClose =
        typeof meta?.chartPreviousClose === "number"
          ? meta.chartPreviousClose
          : typeof meta?.previousClose === "number"
            ? meta.previousClose
            : null;

      if (price !== null) validQuoteCount += 1;

      const timestamp = meta?.regularMarketTime
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : nowIso;

      quotes[holding.symbol] = {
        symbol: holding.symbol,
        price,
        dailyChangePercent: computePercentChange(price, prevClose),
        yearlyChangePercent: computePercentChange(price, yearBase),
        currency: meta?.currency ?? holding.currency,
        timestamp,
        classification: "delayed",
        error:
          price === null
            ? `Quote unavailable for ${holding.symbol}`
            : undefined,
      };
    });

    const validBenchmarks = benchmarks.filter((b) => b.price !== null).length;

    if (validQuoteCount === 0 && validBenchmarks === 0 && cachedResult) {
      return {
        ...cachedResult.data,
        classification: "cached",
        error: "Unable to reach market data provider — showing cached data.",
      };
    }

    const classification: DataClassification = "delayed";
    const result: MarketDataResult = {
      benchmarks,
      quotes,
      fetchedAt: nowIso,
      classification,
      error:
        validQuoteCount === 0
          ? "Market data provider returned no valid stock quotes."
          : undefined,
    };

    if (validQuoteCount > 0 || validBenchmarks > 0) {
      cachedResult = { data: result, cachedAt: nowMs };
    }

    return result;
  }
}

export function getMarketDataProvider(): MarketDataProvider {
  return new YahooFinanceMarketDataProvider();
}

export async function fetchPortfolioMarketData(
  holdings: PortfolioHolding[],
): Promise<MarketDataResult> {
  const provider = getMarketDataProvider();
  return provider.fetchMarketData(holdings);
}
