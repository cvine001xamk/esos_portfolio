import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const YLE_RSS_URL = "https://yle.fi/rss/t/18-19274/fi";
const CACHE_TTL_MS = 5 * 60 * 1000; // Matches Yle's <ttl>5</ttl>
const REQUEST_TIMEOUT_MS = 5000;
const MAX_HEADLINES = 15;

export interface NewsHeadline {
  title: string;
  source: string;
  link: string;
  publishedAt?: string;
}

interface CachedNews {
  headlines: NewsHeadline[];
  fetchedAt: string;
  cachedAt: number;
}

let cachedNews: CachedNews | null = null;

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

function parseYleRss(xmlText: string): NewsHeadline[] {
  const items = xmlText.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  return items.slice(0, MAX_HEADLINES).map((itemXml) => {
    const title = extractTagValue(itemXml, "title") || "Ei otsikkoa";
    const link = extractTagValue(itemXml, "link") || "https://yle.fi";
    const category = extractTagValue(itemXml, "category") || "Yle";
    const pubDate = extractTagValue(itemXml, "pubDate");
    const publishedMs = pubDate ? Date.parse(pubDate) : Number.NaN;
    const publishedAt = Number.isNaN(publishedMs)
      ? undefined
      : new Date(publishedMs).toISOString();
    return { title, source: category, link, publishedAt };
  });
}

export async function GET() {
  const nowMs = Date.now();
  if (cachedNews && nowMs - cachedNews.cachedAt < CACHE_TTL_MS) {
    return NextResponse.json({
      headlines: cachedNews.headlines,
      fetchedAt: cachedNews.fetchedAt,
      error: null,
    });
  }

  try {
    const res = await fetch(YLE_RSS_URL, {
      headers: {
        "User-Agent": "ESOS-Portfolio-Dashboard/1.0",
        Accept: "application/rss+xml, application/xml, text/xml",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Yle RSS HTTP error: ${res.status}`);
    }

    const xmlText = await res.text();
    const headlines = parseYleRss(xmlText);

    if (headlines.length === 0) {
      throw new Error("Yle RSS feed returned no items");
    }

    const fetchedAt = new Date(nowMs).toISOString();
    cachedNews = { headlines, fetchedAt, cachedAt: nowMs };

    return NextResponse.json({
      headlines,
      fetchedAt,
      error: null,
    });
  } catch (err) {
    console.error("Failed to fetch Yle RSS feed:", err);

    if (cachedNews) {
      return NextResponse.json({
        headlines: cachedNews.headlines,
        fetchedAt: cachedNews.fetchedAt,
        error: null,
      });
    }

    return NextResponse.json(
      {
        headlines: [],
        fetchedAt: new Date(nowMs).toISOString(),
        error: "Uutisten lataaminen epäonnistui.",
      },
      { status: 502 },
    );
  }
}
