import { NextResponse } from "next/server";
import { portfolio } from "@/config/portfolio";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 6000;
const MAX_HEADLINES = 150;
const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

export interface HoldingNewsHeadline {
  title: string;
  link: string;
  publishedAt?: string;
}

interface CachedHoldingsNews {
  headlines: HoldingNewsHeadline[];
  fetchedAt: string;
  cachedAt: number;
}

let cachedHoldingsNews: CachedHoldingsNews | null = null;

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    )
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .trim();
}

function extractTagValue(block: string, tagName: string): string | null {
  const match = block.match(
    new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "i"),
  );
  return match ? decodeXmlEntities(match[1]) : null;
}

function stripSourceSuffix(title: string): string {
  const idx = title.lastIndexOf(" - ");
  if (idx > 20) {
    return title.slice(0, idx).trim();
  }
  return title;
}

function mentionsHolding(title: string): boolean {
  const lowerTitle = title.toLowerCase();
  return portfolio.some((h) => {
    const nameMatch = lowerTitle.includes(h.name.toLowerCase());
    const symbolBase = h.symbol.replace(/[-.\d]+$/, "").toLowerCase();
    const symbolMatch =
      symbolBase.length >= 3 &&
      new RegExp(`\\b${symbolBase}\\b`, "i").test(title);
    return nameMatch || symbolMatch;
  });
}

function parseGoogleNewsRssFeeds(
  xmlTexts: string[],
  nowMs: number,
): HoldingNewsHeadline[] {
  const seen = new Set<string>();
  const headlines: HoldingNewsHeadline[] = [];
  const cutoffMs = nowMs - TWO_WEEKS_MS;

  for (const xmlText of xmlTexts) {
    const items = xmlText.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];

    for (const itemXml of items) {
      const rawTitle = extractTagValue(itemXml, "title");
      if (!rawTitle) continue;
      const title = stripSourceSuffix(rawTitle);
      const normalizedTitle = title.toLowerCase();
      if (seen.has(normalizedTitle)) continue;

      const rawPubDate = extractTagValue(itemXml, "pubDate");
      const parsedDate = rawPubDate ? new Date(rawPubDate) : null;
      if (!parsedDate || Number.isNaN(parsedDate.getTime())) continue;
      if (parsedDate.getTime() < cutoffMs) continue;

      if (!mentionsHolding(title)) continue;

      seen.add(normalizedTitle);
      const link = extractTagValue(itemXml, "link") || "https://news.google.com";
      headlines.push({
        title,
        link,
        publishedAt: parsedDate.toISOString(),
      });
    }
  }

  headlines.sort((a, b) => {
    const aMs = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const bMs = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return bMs - aMs;
  });

  return headlines.slice(0, MAX_HEADLINES);
}

function buildHoldingQuery(name: string): string {
  const term = name.includes(" ") || name.includes("-") ? `"${name}"` : name;
  return `${term} when:14d`;
}

async function fetchHoldingRss(name: string): Promise<string> {
  const query = encodeURIComponent(buildHoldingQuery(name));
  const url = `https://news.google.com/rss/search?q=${query}&hl=fi&gl=FI&ceid=FI:fi`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": "ESOS-Portfolio-Dashboard/1.0",
      Accept: "application/rss+xml, application/xml, text/xml",
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Google News RSS HTTP error for ${name}: ${res.status}`);
  }

  return res.text();
}

export async function GET() {
  const nowMs = Date.now();
  if (
    cachedHoldingsNews &&
    nowMs - cachedHoldingsNews.cachedAt < CACHE_TTL_MS
  ) {
    return NextResponse.json({
      headlines: cachedHoldingsNews.headlines,
      fetchedAt: cachedHoldingsNews.fetchedAt,
      error: null,
    });
  }

  try {
    const results = await Promise.allSettled(
      portfolio.map((h) => fetchHoldingRss(h.name)),
    );
    const xmlTexts = results
      .filter(
        (r): r is PromiseFulfilledResult<string> => r.status === "fulfilled",
      )
      .map((r) => r.value);

    if (xmlTexts.length === 0) {
      throw new Error("All Google News RSS requests failed");
    }

    const headlines = parseGoogleNewsRssFeeds(xmlTexts, nowMs);
    const fetchedAt = new Date().toISOString();

    cachedHoldingsNews = {
      headlines,
      fetchedAt,
      cachedAt: nowMs,
    };

    return NextResponse.json({
      headlines,
      fetchedAt,
      error: null,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Uutisten haku epäonnistui";
    return NextResponse.json(
      {
        headlines: cachedHoldingsNews?.headlines ?? [],
        fetchedAt: cachedHoldingsNews?.fetchedAt ?? null,
        error: message,
      },
      { status: cachedHoldingsNews ? 200 : 502 },
    );
  }
}
