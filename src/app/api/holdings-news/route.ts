import { NextResponse } from "next/server";
import { portfolio } from "@/config/portfolio";

export const dynamic = "force-dynamic";

const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 6000;
const MAX_HEADLINES = 25;

export interface HoldingNewsHeadline {
  title: string;
  link: string;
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

function parseGoogleNewsRss(xmlText: string): HoldingNewsHeadline[] {
  const items = xmlText.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const seen = new Set<string>();
  const headlines: HoldingNewsHeadline[] = [];

  for (const itemXml of items) {
    const rawTitle = extractTagValue(itemXml, "title");
    if (!rawTitle) continue;
    const title = stripSourceSuffix(rawTitle);
    if (seen.has(title)) continue;
    seen.add(title);

    const link = extractTagValue(itemXml, "link") || "https://news.google.com";
    headlines.push({ title, link });
    if (headlines.length >= MAX_HEADLINES) break;
  }

  return headlines;
}

function buildSearchQuery(): string {
  const terms = portfolio.map((h) =>
    h.name.includes(" ") ? `"${h.name}"` : h.name,
  );
  return terms.join(" OR ");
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
    const query = encodeURIComponent(buildSearchQuery());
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
      throw new Error(`Google News RSS HTTP error: ${res.status}`);
    }

    const xmlText = await res.text();
    const headlines = parseGoogleNewsRss(xmlText);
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
