import { NextResponse } from "next/server";
import { portfolio } from "@/config/portfolio";
import { fetchPortfolioMarketData } from "@/services/marketDataService";
import { fetchPortfolioDividends } from "@/services/dividendService";
import { calculatePortfolioAllocation } from "@/lib/portfolioCalculations";

export const dynamic = "force-dynamic";

/**
 * Minimal JSON payload for client-side auto-refresh.
 * Raw share quantities and euro holding values are intentionally omitted.
 */
export async function GET() {
  const [marketData, dividends] = await Promise.all([
    fetchPortfolioMarketData(portfolio),
    fetchPortfolioDividends(portfolio),
  ]);

  const allocation = calculatePortfolioAllocation(portfolio, marketData.quotes);

  return NextResponse.json({
    benchmarks: marketData.benchmarks,
    allocation,
    dividends,
    fetchedAt: marketData.fetchedAt,
    classification: marketData.classification,
    error: marketData.error ?? null,
  });
}
