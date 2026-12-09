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

interface YahooChartResult {
  meta: YahooChartMeta | null;
  closes: number[];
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
  { symbol: "CL=F", label: "Oil", currency: "USD" },
  { symbol: "BTC-USD", label: "Bitcoin", currency: "USD" },
];

function toYahooSymbol(symbol: string): string {
  if (symbol.startsWith("^") || symbol.includes(".")) return symbol;
  return `${symbol}.HE`;
}

async function fetchYahooChart(
  yahooSymbol: string,
  range: "1d" | "1mo" | "1y" = "1d",
  interval: "1d" | "1mo" = "1d",
): Promise<YahooChartResult> {
  try {
    const url = `${YAHOO_BASE_URL}/${encodeURIComponent(yahooSymbol)}?interval=${interval}&range=${range}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return { meta: null, closes: [] };
    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: YahooChartMeta;
          indicators?: {
            quote?: Array<{ close?: Array<number | null | undefined> }>;
          };
        }>;
      };
    };
    const result = json?.chart?.result?.[0];
    const rawCloses = result?.indicators?.quote?.[0]?.close ?? [];
    const closes = rawCloses.filter(
      (v): v is number => typeof v === "number" && Number.isFinite(v),
    );
    return {
      meta: result?.meta ?? null,
      closes,
    };
  } catch {
    return { meta: null, closes: [] };
  }
}

async function fetchYahooChartMeta(
  yahooSymbol: string,
  range: "1d" | "1mo" | "1y" = "1d",
  interval: "1d" | "1mo" = "1d",
): Promise<YahooChartMeta | null> {
  const { meta } = await fetchYahooChart(yahooSymbol, range, interval);
  return meta;
}

function buildSparklinePoints(closes: number[]): string | undefined {
  if (closes.length < 2) return undefined;
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min;
  const width = 100;
  const paddingY = 2;
  const usableHeight = 30 - paddingY * 2;

  return closes
    .map((val, idx) => {
      const x = (idx / (closes.length - 1)) * width;
      const y =
        range === 0 ? 15 : paddingY + ((max - val) / range) * usableHeight;
      return `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`;
    })
    .join(" ");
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

    const [benchmarkMetas, holdingCharts, yearlyBases] = await Promise.all([
      Promise.all(BENCHMARK_CONFIG.map((b) => fetchYahooChartMeta(b.symbol))),
      Promise.all(
        holdings.map((h) =>
          fetchYahooChart(toYahooSymbol(h.symbol), "1mo", "1d"),
        ),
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
      const { meta, closes } = holdingCharts[idx];
      const yearBase = yearlyBases[idx];
      const price =
        typeof meta?.regularMarketPrice === "number" &&
        Number.isFinite(meta.regularMarketPrice)
          ? meta.regularMarketPrice
          : null;
      const prevClose =
        typeof meta?.previousClose === "number" &&
        Number.isFinite(meta.previousClose)
          ? meta.previousClose
          : closes.length >= 2
            ? closes[closes.length - 2]
            : null;

      if (price !== null) validQuoteCount += 1;

      const timestamp = meta?.regularMarketTime
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : nowIso;

      const sparklinePoints = buildSparklinePoints(closes);
      const monthlyChangePercent =
        closes.length >= 2
          ? computePercentChange(closes[closes.length - 1], closes[0])
          : null;

      quotes[holding.symbol] = {
        symbol: holding.symbol,
        price,
        dailyChangePercent: computePercentChange(price, prevClose),
        yearlyChangePercent: computePercentChange(price, yearBase),
        sparklinePoints,
        monthlyChangePercent,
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
