import { portfolio } from "@/config/portfolio";
import { fetchPortfolioMarketData } from "@/services/marketDataService";
import { fetchPortfolioDividends } from "@/services/dividendService";
import { calculatePortfolioAllocation } from "@/lib/portfolioCalculations";
import { DashboardLiveView } from "@/components/dashboard/DashboardLiveView";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [marketData, dividends] = await Promise.all([
    fetchPortfolioMarketData(portfolio),
    fetchPortfolioDividends(portfolio),
  ]);

  const allocation = calculatePortfolioAllocation(portfolio, marketData.quotes);

  return (
    <DashboardLiveView
      initialIndex={marketData.index}
      initialAllocation={allocation}
      initialDividends={dividends}
      initialFetchedAt={marketData.fetchedAt}
      initialClassification={marketData.classification}
    />
  );
}
