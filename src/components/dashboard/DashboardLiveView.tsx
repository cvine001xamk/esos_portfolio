"use client";

import { useEffect, useRef, useState } from "react";
import type { DataClassification, MarketBenchmark } from "@/types/marketData";
import type { PortfolioAllocationSummary } from "@/types/portfolio";
import type { DividendSummary } from "@/types/dividends";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MarketOverview } from "@/components/dashboard/MarketOverview";
import { PortfolioAllocation } from "@/components/dashboard/PortfolioAllocation";
import { DividendOverview } from "@/components/dashboard/DividendOverview";
import { UpcomingEvents } from "@/components/dashboard/UpcomingEvents";
import { HoldingsNewsCard } from "@/components/dashboard/HoldingsNewsCard";
import NewsFeedBox from "./NewsFeedBox";

export type FlashDirection = "up" | "down";

interface DashboardLiveViewProps {
  initialBenchmarks: MarketBenchmark[];
  initialAllocation: PortfolioAllocationSummary;
  initialDividends: DividendSummary;
  initialFetchedAt: string;
  initialClassification: DataClassification;
  initialError: string | null;
}

const POLL_INTERVAL_MS = 5 * 60_000;
const FLASH_DURATION_MS = 1_500;

export function DashboardLiveView({
  initialBenchmarks,
  initialAllocation,
  initialDividends,
  initialFetchedAt,
  initialClassification,
  initialError,
}: DashboardLiveViewProps) {
  const [benchmarks, setBenchmarks] =
    useState<MarketBenchmark[]>(initialBenchmarks);
  const [allocation, setAllocation] =
    useState<PortfolioAllocationSummary>(initialAllocation);
  const [dividends, setDividends] = useState<DividendSummary>(initialDividends);
  const [fetchedAt, setFetchedAt] = useState<string>(initialFetchedAt);
  const [classification, setClassification] = useState<DataClassification>(
    initialClassification,
  );
  const [error, setError] = useState<string | null>(initialError);
  const [flashMap, setFlashMap] = useState<Record<string, FlashDirection>>({});

  const prevValuesRef = useRef<Record<string, number | null>>({});

  // Seed previous values on mount (price for benchmarks & holdings)
  useEffect(() => {
    const seed: Record<string, number | null> = {};
    for (const b of initialBenchmarks) {
      seed[b.symbol] = b.price;
    }
    for (const h of initialAllocation.holdings) {
      seed[h.symbol] = h.price;
    }
    prevValuesRef.current = seed;
  }, [initialBenchmarks, initialAllocation]);

  useEffect(() => {
    let cancelled = false;
    let flashTimer: ReturnType<typeof setTimeout> | null = null;

    async function refresh() {
      try {
        const res = await fetch("/api/portfolio", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const payload = (await res.json()) as {
          benchmarks: MarketBenchmark[];
          allocation: PortfolioAllocationSummary;
          dividends: DividendSummary;
          fetchedAt: string;
          classification: DataClassification;
          error: string | null;
        };

        if (cancelled) return;

        const nextFlash: Record<string, FlashDirection> = {};
        const nextPrev: Record<string, number | null> = {};

        for (const b of payload.benchmarks) {
          const prevVal = prevValuesRef.current[b.symbol];
          const currVal = b.price;
          nextPrev[b.symbol] = currVal;
          if (
            typeof prevVal === "number" &&
            typeof currVal === "number" &&
            Math.abs(currVal - prevVal) > 0.0001
          ) {
            nextFlash[b.symbol] = currVal > prevVal ? "up" : "down";
          }
        }

        for (const h of payload.allocation.holdings) {
          const prevVal = prevValuesRef.current[h.symbol];
          const currVal = h.price;
          nextPrev[h.symbol] = currVal;
          if (
            typeof prevVal === "number" &&
            typeof currVal === "number" &&
            Math.abs(currVal - prevVal) > 0.0001
          ) {
            nextFlash[h.symbol] = currVal > prevVal ? "up" : "down";
          }
        }

        prevValuesRef.current = nextPrev;
        setBenchmarks(payload.benchmarks);
        setAllocation(payload.allocation);
        setDividends(payload.dividends);
        setFetchedAt(payload.fetchedAt);
        setClassification(payload.classification);
        setError(payload.error);

        if (Object.keys(nextFlash).length > 0) {
          setFlashMap(nextFlash);
          if (flashTimer) clearTimeout(flashTimer);
          flashTimer = setTimeout(() => {
            if (!cancelled) setFlashMap({});
          }, FLASH_DURATION_MS);
        }
      } catch {
        // Silent retry on next interval; existing data stays visible
      }
    }

    const intervalId = setInterval(refresh, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
      if (flashTimer) clearTimeout(flashTimer);
    };
  }, []);

  const alertMessage =
    error ??
    (allocation.hasIncompleteData
      ? "Some holding prices are unavailable — excluded from allocation bar."
      : null);

  return (
    <main className="flex min-h-[calc(100dvh-1.5rem)] flex-col gap-2 lg:h-[calc(100dvh-1.5rem)]">
      {/* Minimal view-wide red alert strip on top only when an alert exists */}
      {alertMessage && (
        <div
          role="alert"
          className="w-full rounded-lg bg-rose-600 px-3 py-1 text-center text-xs font-medium text-white"
        >
          {alertMessage}
        </div>
      )}

      <DashboardHeader
        lastUpdated={fetchedAt}
        classification={classification}
      />

      {/* 1. Wide 5-item market strip (OMXH, DAX, S&P 500, Gold, Bitcoin) */}
      <MarketOverview benchmarks={benchmarks} flashMap={flashMap} />

      <NewsFeedBox />

      {/* 2–3. Two-column responsive grid */}
      <div className="grid grid-cols-1 gap-2.5 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:grid-rows-1 lg:items-stretch">
        <div className="min-w-0 lg:col-span-8 lg:min-h-0">
          <PortfolioAllocation allocation={allocation} flashMap={flashMap} />
        </div>
        <div className="flex min-w-0 flex-col gap-2.5 lg:col-span-4 lg:min-h-0">
          {/* Kytketään toistaiseksi osinkonäkymä pois päältä */}
          {/* <DividendOverview dividends={dividends} /> */}

          <UpcomingEvents />

          <HoldingsNewsCard />
        </div>
      </div>
    </main>
  );
}
