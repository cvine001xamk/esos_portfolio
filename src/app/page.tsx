import { portfolio } from "@/config/portfolio";
import { fetchPortfolioMarketData } from "@/services/marketDataService";
import { fetchPortfolioDividends } from "@/services/dividendService";
import { calculatePortfolioAllocation } from "@/lib/portfolioCalculations";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MarketOverview } from "@/components/dashboard/MarketOverview";
import { PortfolioAllocation } from "@/components/dashboard/PortfolioAllocation";
import { HoldingsList } from "@/components/dashboard/HoldingsList";
import { DividendOverview } from "@/components/dashboard/DividendOverview";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [marketData, dividends] = await Promise.all([
    fetchPortfolioMarketData(portfolio),
    fetchPortfolioDividends(portfolio),
  ]);

  const allocation = calculatePortfolioAllocation(portfolio, marketData.quotes);

  return (
    <main className="flex flex-col gap-4 lg:h-[calc(100vh-2.5rem)] lg:overflow-hidden">
      <DashboardHeader
        lastUpdated={marketData.fetchedAt}
        classification={marketData.classification}
      />

      {/* 1. Helsinki market overview */}
      <MarketOverview index={marketData.index} />

      {/* 2–4. Three-column non-scrollable desktop grid */}
      <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-4 lg:max-h-full lg:overflow-y-auto">
          <PortfolioAllocation allocation={allocation} />
        </div>
        <div className="lg:col-span-4 lg:max-h-full lg:overflow-y-auto">
          <HoldingsList holdings={allocation.holdings} />
        </div>
        <div className="lg:col-span-4 lg:max-h-full lg:overflow-y-auto">
          <DividendOverview dividends={dividends} />
        </div>
      </div>
    </main>
  );
}
