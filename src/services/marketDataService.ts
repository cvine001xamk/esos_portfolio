import type {
  DataClassification,
  MarketDataResult,
  MarketIndexOverview,
  MarketStatus,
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
  exchangeDataDelayedBy?: number;
}

const YAHOO_BASE_URL = "https://query1.finance.yahoo.com/v8/finance/chart";
const REQUEST_TIMEOUT_MS = 5000;
const CACHE_TTL_MS = Number(process.env.MARKET_DATA_CACHE_TTL_SECONDS ?? 60) * 1000;

let cachedResult: { data: MarketDataResult; cachedAt: number } | null = null;

function toYahooSymbol(symbol: string): string {
  if (symbol.startsWith("^") || symbol.includes(".")) return symbol;
  return `${symbol}.HE`;
}

function getHelsinkiMarketStatus(): MarketStatus {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Helsinki",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");

    if (weekday === "Sat" || weekday === "Sun") return "closed";
    const totalMinutes = hour * 60 + minute;
    // Nasdaq Helsinki continuous trading: 10:00 - 18:30 EET/EEST
    return totalMinutes >= 10 * 60 && totalMinutes < 18 * 60 + 30 ? "open" : "closed";
  } catch {
    return "unavailable";
  }
}

async function fetchYahooChartMeta(yahooSymbol: string): Promise<YahooChartMeta | null> {
  try {
    const url = `${YAHOO_BASE_URL}/${encodeURIComponent(yahooSymbol)}?interval=1d&range=1d`;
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

function computeDailyChangePercent(price: number | null, prevClose: number | null): number | null {
  if (
    price === null ||
    prevClose === null ||
    !Number.isFinite(price) ||
    !Number.isFinite(prevClose) ||
    prevClose <= 0
  ) {
    return null;
  }
  return ((price - prevClose) / prevClose) * 100;
}

class YahooFinanceMarketDataProvider implements MarketDataProvider {
  name = "Yahoo Finance (OMXH, ~15 min delayed)";

  async fetchMarketData(holdings: PortfolioHolding[]): Promise<MarketDataResult> {
    const nowMs = Date.now();
    if (cachedResult && nowMs - cachedResult.cachedAt < CACHE_TTL_MS) {
      return cachedResult.data;
    }

    const nowIso = new Date(nowMs).toISOString();
    const marketStatus = getHelsinkiMarketStatus();

    const [indexMeta, ...holdingMetas] = await Promise.all([
      fetchYahooChartMeta("^OMXHPI"),
      ...holdings.map((h) => fetchYahooChartMeta(toYahooSymbol(h.symbol))),
    ]);

    const quotes: Record<string, StockQuote> = {};
    let validQuoteCount = 0;

    holdings.forEach((holding, idx) => {
      const meta = holdingMetas[idx];
      const price =
        typeof meta?.regularMarketPrice === "number" && Number.isFinite(meta.regularMarketPrice)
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
        dailyChangePercent: computeDailyChangePercent(price, prevClose),
        currency: meta?.currency ?? holding.currency,
        timestamp,
        classification: "delayed",
        error: price === null ? `Quote unavailable for ${holding.symbol}` : undefined,
      };
    });

    const indexPrice =
      typeof indexMeta?.regularMarketPrice === "number" &&
      Number.isFinite(indexMeta.regularMarketPrice)
        ? indexMeta.regularMarketPrice
        : null;
    const indexPrevClose =
      typeof indexMeta?.chartPreviousClose === "number"
        ? indexMeta.chartPreviousClose
        : typeof indexMeta?.previousClose === "number"
          ? indexMeta.previousClose
          : null;

    const index: MarketIndexOverview = {
      symbol: "OMXHPI",
      name: "OMX Helsinki All-Share Index (OMXHPI)",
      level: indexPrice,
      dailyChangePercent: computeDailyChangePercent(indexPrice, indexPrevClose),
      status: indexPrice !== null ? marketStatus : "unavailable",
      lastUpdated: indexMeta?.regularMarketTime
        ? new Date(indexMeta.regularMarketTime * 1000).toISOString()
        : nowIso,
      classification: "delayed",
      note:
        indexPrice === null
          ? "Helsinki market index data is temporarily unavailable."
          : "Quotes provided via Yahoo Finance (~15 min delayed).",
    };

    // If every fetch failed and we have a cached response, return cached data clearly labelled
    if (validQuoteCount === 0 && indexPrice === null && cachedResult) {
      return {
        ...cachedResult.data,
        classification: "cached",
        index: {
          ...cachedResult.data.index,
          classification: "cached",
          note: "Live refresh failed — showing last cached market data.",
        },
        error: "Unable to reach market data provider; showing cached data.",
      };
    }

    const classification: DataClassification = "delayed";
    const result: MarketDataResult = {
      index,
      quotes,
      fetchedAt: nowIso,
      classification,
      error:
        validQuoteCount === 0
          ? "Market data provider returned no valid quotes."
          : undefined,
    };

    if (validQuoteCount > 0 || indexPrice !== null) {
      cachedResult = { data: result, cachedAt: nowMs };
    }

    return result;
  }
}

export function getMarketDataProvider(): MarketDataProvider {
  return new YahooFinanceMarketDataProvider();
}

export async function fetchPortfolioMarketData(
  holdings: PortfolioHolding[]
): Promise<MarketDataResult> {
  const provider = getMarketDataProvider();
  return provider.fetchMarketData(holdings);
}
