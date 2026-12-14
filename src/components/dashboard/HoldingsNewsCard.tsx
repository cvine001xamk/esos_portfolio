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

const EXCLUDED_HEADLINE_SUBSTRINGS: string[] = [
  "nokia are",
  "nokia-are",
  "bc nokia",
  "nokian kaupun",
  "kotivideot",
  "tappara",
  "ilves",
];

function isHeadlineExcluded(title: string): boolean {
  const normalizedTitle = title.toLowerCase();
  return EXCLUDED_HEADLINE_SUBSTRINGS.some((term) => {
    const normalizedTerm = term.trim().toLowerCase();
    return (
      normalizedTerm.length > 0 && normalizedTitle.includes(normalizedTerm)
    );
  });
}

function formatHeadlineAge(
  publishedAt?: string,
  nowMs = Date.now(),
): string | null {
  if (!publishedAt) return null;
  const publishedMs = new Date(publishedAt).getTime();
  if (Number.isNaN(publishedMs)) return null;

  const diffSeconds = Math.max(0, Math.floor((nowMs - publishedMs) / 1000));
  if (diffSeconds < 60) return "juuri nyt";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} min sitten`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} t sitten`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} pv sitten`;

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffDays < 30) return `${diffWeeks} vk sitten`;

  const diffMonths = Math.floor(diffDays / 30);
  if (diffDays < 365) return `${diffMonths} kk sitten`;

  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears} v sitten`;
}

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
    const visibleHeadlines = headlines.filter(
      (headline) => !isHeadlineExcluded(headline.title),
    );

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, []);

  const visibleHeadlines = headlines.filter(
    (headline) => !isHeadlineExcluded(headline.title),
  );

  return (
    <Card className="flex flex-col p-3 sm:p-3.5 lg:min-h-0 lg:flex-1">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          Salkun uutiset
        </h2>
        {error && <span className="text-xs text-rose-600">{error}</span>}
      </div>

      <div
        aria-label="Salkun yhtiöiden uutisotsikot"
        className="vertical-marquee-wrapper relative h-56 overflow-hidden lg:h-auto lg:min-h-0 lg:flex-1"
      >
        <div className="animate-scroll-up">
          {[...visibleHeadlines, ...visibleHeadlines].map((headline, index) => {
            const ageLabel = formatHeadlineAge(headline.publishedAt);
            const visibleHeadlines = headlines.filter(
              (headline) => !isHeadlineExcluded(headline.title),
            );

            return (
              <a
                key={`${headline.link}-${index}`}
                href={headline.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-baseline justify-between gap-3 border-b border-slate-200 py-2 text-sm font-medium text-slate-800 transition-colors hover:text-sky-700"
              >
                <span>{headline.title}</span>
                {ageLabel && (
                  <span className="shrink-0 text-xs font-normal text-slate-400">
                    {ageLabel}
                  </span>
                )}
              </a>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
