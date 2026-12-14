import React, { useEffect, useState } from "react";
import type { NewsHeadline } from "@/app/api/news/route";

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

const FALLBACK_HEADLINES: NewsHeadline[] = [
  {
    title: "Ladataan Ylen tuoreimpia uutisia...",
    source: "Yle",
    link: "https://yle.fi",
  },
];

const NewsFeedBox: React.FC = () => {
  const [headlines, setHeadlines] =
    useState<NewsHeadline[]>(FALLBACK_HEADLINES);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchYleHeadlines = async () => {
      try {
        const response = await fetch("/api/news", { cache: "no-store" });
        const payload = (await response.json()) as {
          headlines?: NewsHeadline[];
          error?: string | null;
        };

        if (cancelled) return;

        if (
          response.ok &&
          Array.isArray(payload.headlines) &&
          payload.headlines.length > 0
        ) {
          setHeadlines(payload.headlines);
          setError(null);
        } else {
          throw new Error(payload.error || `HTTP error: ${response.status}`);
        }
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch Yle RSS feed:", err);
        setError("Uutisten lataaminen epäonnistui.");
      }
    };

    fetchYleHeadlines();

    // Refresh feed every 5 minutes (matches Yle's <ttl>5</ttl> update interval)
    const intervalId = setInterval(fetchYleHeadlines, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, []);

  return (
    <section
      aria-label="Yle Uutiset Talous"
      className="news-feed-container rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-slate-100 shadow-sm"
    >
      <div className="mb-1 flex items-center justify-between border-b border-slate-700/80 pb-1">
        <h2 className="text-xs font-semibold tracking-wide text-slate-200 sm:text-sm">
          📰 Yle Uutiset / Talous: Tuoreimmat
        </h2>
        {error && <span className="text-xs text-rose-400">{error}</span>}
      </div>

      <div className="marquee-wrapper w-full overflow-hidden py-0.5">
        <div className="news-marquee animate-scroll flex">
          {/* Render list twice for a seamless infinite loop */}
          {[...headlines, ...headlines].map((headline, index) => {
            const ageLabel = formatHeadlineAge(headline.publishedAt);
            return (
              <a
                key={`${headline.link}-${index}`}
                href={headline.link}
                target="_blank"
                rel="noopener noreferrer"
                className="news-item group mx-5 flex cursor-pointer items-center whitespace-nowrap"
              >
                <span className="mr-2.5 shrink-0 text-xs font-medium text-slate-100 transition duration-150 group-hover:text-sky-400 sm:text-sm">
                  {headline.title}
                </span>

                <span className="mr-2.5 shrink-0 rounded-full bg-sky-600/90 px-2 py-0.5 text-[11px] font-medium text-white">
                  {headline.source}
                </span>

                {ageLabel && (
                  <span className="mr-2.5 shrink-0 text-[11px] font-normal text-slate-400">
                    {ageLabel}
                  </span>
                )}

                <svg
                  className="h-3 w-3 shrink-0 text-slate-400 transition duration-150 group-hover:text-sky-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                  />
                </svg>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default NewsFeedBox;
