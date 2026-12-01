"use client";

import { useEffect, useRef, useState } from "react";
import type { DataClassification, MarketIndexOverview } from "@/types/marketData";
import type { PortfolioAllocationSummary } from "@/types/portfolio";
import type { DividendSummary } from "@/types/dividends";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MarketOverview } from "@/components/dashboard/MarketOverview";
import { PortfolioAllocation } from "@/components/dashboard/PortfolioAllocation";
import { HoldingsList } from "@/components/dashboard/HoldingsList";
import { DividendOverview } from "@/components/dashboard/DividendOverview";

export type FlashDirection = "up" | "down";

interface DashboardLiveViewProps {
  initialIndex: MarketIndexOverview;
  initialAllocation: PortfolioAllocationSummary;
  initialDividends: DividendSummary;
  initialFetchedAt: string;
  initialClassification: DataClassification;
}

const POLL_INTERVAL_MS = 60_000;
const FLASH_DURATION_MS = 1_500;

export function DashboardLiveView({
  initialIndex,
  initialAllocation,
  initialDividends,
  initialFetchedAt,
  initialClassification,
}: DashboardLiveViewProps) {
  const [index, setIndex] = useState<MarketIndexOverview>(initialIndex);
  const [allocation, setAllocation] = useState<PortfolioAllocationSummary>(initialAllocation);
  const [dividends, setDividends] = useState<DividendSummary>(initialDividends);
  const [fetchedAt, setFetchedAt] = useState<string>(initialFetchedAt);
  const [classification, setClassification] = useState<DataClassification>(initialClassification);
  const [flashMap, setFlashMap] = useState<Record<string, FlashDirection>>({});

  const prevChangesRef = useRef<Record<string, number | null>>({});

  // Seed previous values on mount
  useEffect(() => {
    const seed: Record<string, number | null> = {
      [initialIndex.symbol]: initialIndex.dailyChangePercent,
    };
    for (const h of initialAllocation.holdings) {
      seed[h.symbol] = h.dailyChangePercent;
    }
    prevChangesRef.current = seed;
  }, [initialIndex, initialAllocation]);

  useEffect(() => {
    let cancelled = false;
    let flashTimer: ReturnType<typeof setTimeout> | null = null;

    async function refresh() {
      try {
        const res = await fetch("/api/portfolio", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const payload = (await res.json()) as {
          index: MarketIndexOverview;
          allocation: PortfolioAllocationSummary;
          dividends: DividendSummary;
          fetchedAt: string;
          classification: DataClassification;
        };

        if (cancelled) return;

        const nextFlash: Record<string, FlashDirection> = {};
        const nextPrev: Record<string, number | null> = {};

        // Compare index change
        const prevIdx = prevChangesRef.current[payload.index.symbol];
        const currIdx = payload.index.dailyChangePercent;
        nextPrev[payload.index.symbol] = currIdx;
        if (
          typeof prevIdx === "number" &&
          typeof currIdx === "number" &&
          Math.abs(currIdx - prevIdx) > 0.0001
        ) {
          nextFlash[payload.index.symbol] = currIdx > prevIdx ? "up" : "down";
        }

        // Compare each holding's daily change
        for (const h of payload.allocation.holdings) {
          const prevVal = prevChangesRef.current[h.symbol];
          const currVal = h.dailyChangePercent;
          nextPrev[h.symbol] = currVal;
          if (
            typeof prevVal === "number" &&
            typeof currVal === "number" &&
            Math.abs(currVal - prevVal) > 0.0001
          ) {
            nextFlash[h.symbol] = currVal > prevVal ? "up" : "down";
          }
        }

        prevChangesRef.current = nextPrev;
        setIndex(payload.index);
        setAllocation(payload.allocation);
        setDividends(payload.dividends);
        setFetchedAt(payload.fetchedAt);
        setClassification(payload.classification);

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

  return (
    <main className="flex flex-col gap-4 lg:h-[calc(100vh-2.5rem)] lg:overflow-hidden">
      <DashboardHeader lastUpdated={fetchedAt} classification={classification} />

      {/* 1. Helsinki market overview */}
      <MarketOverview index={index} flash={flashMap[index.symbol]} />

      {/* 2–4. Three-column non-scrollable desktop grid */}
      <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-4 lg:max-h-full lg:overflow-y-auto">
          <PortfolioAllocation allocation={allocation} flashMap={flashMap} />
        </div>
        <div className="lg:col-span-4 lg:max-h-full lg:overflow-y-auto">
          <HoldingsList holdings={allocation.holdings} flashMap={flashMap} />
        </div>
        <div className="lg:col-span-4 lg:max-h-full lg:overflow-y-auto">
          <DividendOverview dividends={dividends} />
        </div>
      </div>
    </main>
  );
}
