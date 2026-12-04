import React, { useEffect, useState } from "react";

interface NewsHeadline {
  title: string;
  source: string;
  link: string;
}

const YLE_RSS_URL = "https://yle.fi/rss/t/18-19274/fi";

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
    const fetchYleHeadlines = async () => {
      try {
        // Use a CORS proxy to fetch the raw XML from Yle in the browser
        const proxyUrl = `https://allorigins.win{encodeURIComponent(YLE_RSS_URL)}`;
        const response = await fetch(proxyUrl);

        if (!response.ok) {
          throw new Error(`HTTP error: ${response.status}`);
        }

        const xmlText = await response.text();
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, "text/xml");
        const items = Array.from(xmlDoc.querySelectorAll("item"));

        const parsedHeadlines: NewsHeadline[] = items
          .slice(0, 15)
          .map((item) => {
            const title =
              item.querySelector("title")?.textContent?.trim() || "Ei otsikkoa";
            const link =
              item.querySelector("link")?.textContent?.trim() ||
              "https://yle.fi";
            // Grab the first <category> tag from the item, defaulting to "Yle"
            const category =
              item.querySelector("category")?.textContent?.trim() || "Yle";

            return {
              title,
              source: category,
              link,
            };
          });

        if (parsedHeadlines.length > 0) {
          setHeadlines(parsedHeadlines);
          setError(null);
        }
      } catch (err) {
        console.error("Failed to fetch Yle RSS feed:", err);
        setError("Uutisten lataaminen epäonnistui.");
      }
    };

    fetchYleHeadlines();

    // Refresh feed every 5 minutes (matches Yle's <ttl>5</ttl> update interval)
    const intervalId = setInterval(fetchYleHeadlines, 5 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="news-feed-container bg-gray-300 p-4 rounded-xl shadow-lg">
      <div className="flex items-center justify-between mb-2 border-b border-gray-700 pb-1">
        <h3 className="text-lg font-semibold text-slate-900">
          📰 Yle Uutiset / Talous: Tuoreimmat
        </h3>
        {error && <span className="text-xs text-red-400">{error}</span>}
      </div>

      <div
        className="marquee-wrapper overflow-hidden py-2"
        style={{ width: "100%" }}
      >
        <div className="news-marquee flex animate-scroll">
          {/* Render list twice for a seamless infinite loop */}
          {[...headlines, ...headlines].map((headline, index) => (
            <a
              key={`${headline.link}-${index}`}
              href={headline.link}
              target="_blank"
              rel="noopener noreferrer"
              className="news-item flex items-center mx-6 whitespace-nowrap cursor-pointer group"
            >
              {/* Headline Text */}
              <span className="text-sm text-gray-200 font-medium shrink-0 mr-3 group-hover:text-blue-400 transition duration-150">
                {headline.title}
              </span>

              {/* Category Tag */}
              <span className="text-xs bg-blue-600/80 px-2 py-0.5 rounded-full text-white shrink-0 mr-3">
                {headline.source}
              </span>

              {/* External Link Arrow */}
              <svg
                className="w-3 h-3 text-gray-500 group-hover:text-blue-400 transition duration-150"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NewsFeedBox;
