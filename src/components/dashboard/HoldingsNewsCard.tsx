"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import type { HoldingNewsHeadline } from "@/app/api/holdings-news/route";

const FALLBACK_HEADLINES: HoldingNewsHeadline[] = [
  {
    title: "Ladataan salkun yhtiöiden tuoreimpia uutisia...",
    link: "https://news.google.com/?hl=fi&gl=FI&ceid=FI:fi",
  },
];

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export function HoldingsNewsCard() {
  const [headlines, setHeadlines] =
    useState<HoldingNewsHeadline[]>(FALLBACK_HEADLINES);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchHeadlines() {
      try {
        const res = await fetch("/api/holdings-news", { cache: "no-store" });
        const payload = (await res.json()) as {
          headlines?: HoldingNewsHeadline[];
          error?: string | null;
        };

        if (cancelled) return;

        if (
          res.ok &&
          Array.isArray(payload.headlines) &&
          payload.headlines.length > 0
        ) {
          setHeadlines(payload.headlines);
          setError(null);
        } else {
          throw new Error(payload.error || `HTTP ${res.status}`);
        }
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch holdings news:", err);
        setError("Uutisten lataaminen epäonnistui.");
      }
    }

    fetchHeadlines();
    const intervalId = setInterval(fetchHeadlines, REFRESH_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, []);

  return (
    <Card className="flex flex-col p-3 sm:p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          Salkun uutiset
        </h2>
        {error && <span className="text-xs text-rose-600">{error}</span>}
      </div>

      <div
        aria-label="Salkun yhtiöiden uutisotsikot"
        className="vertical-marquee-wrapper relative h-56 overflow-hidden"
      >
        <div className="animate-scroll-down">
          {[...headlines, ...headlines].map((headline, index) => (
            <a
              key={`${headline.link}-${index}`}
              href={headline.link}
              target="_blank"
              rel="noopener noreferrer"
              className="block border-b border-slate-200 py-2 text-sm font-medium text-slate-800 transition-colors hover:text-sky-700"
            >
              {headline.title}
            </a>
          ))}
        </div>
      </div>
    </Card>
  );
}
