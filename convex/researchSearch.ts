import { v } from "convex/values";
import { action } from "./_generated/server";
import { requireOwner } from "./auth";

const SEARCH_ENDPOINT = "https://api.search.tinyfish.ai";
const MAX_QUERY_LENGTH = 300;
const MAX_RESULTS = 8;

type TinyFishResult = {
  title: string;
  url: string;
  snippet: string;
  siteName: string;
  date?: string;
};

function safeText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export const search = action({
  args: {
    query: v.string(),
    location: v.optional(v.string()),
    language: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ results: TinyFishResult[]; totalResults: number }> => {
    await requireOwner(ctx);

    const query = args.query.trim();
    if (query.length < 2 || query.length > MAX_QUERY_LENGTH) {
      throw new Error(`Search query must be between 2 and ${MAX_QUERY_LENGTH} characters.`);
    }

    const apiKey = process.env.TINYFISH_API_KEY;
    if (!apiKey) {
      throw new Error("TinyFish is not configured on the OpenWorks backend yet.");
    }

    const url = new URL(SEARCH_ENDPOINT);
    url.searchParams.set("query", query);
    url.searchParams.set("location", safeText(args.location, 2).toUpperCase() || "US");
    url.searchParams.set("language", safeText(args.language, 8) || "en");

    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method: "GET",
        headers: { "X-API-Key": apiKey, "Accept": "application/json" },
      });
    } catch {
      throw new Error("TinyFish search could not be reached. Please try again.");
    }

    if (response.status === 401 || response.status === 403) {
      throw new Error("TinyFish rejected the API key. Check the server-side TinyFish configuration.");
    }
    if (response.status === 429) {
      throw new Error("TinyFish search rate limit reached. Wait a moment and try again.");
    }
    if (!response.ok) throw new Error(`TinyFish search failed (HTTP ${response.status}).`);

    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") throw new Error("TinyFish returned an unexpected response.");

    const data = payload as { results?: unknown; total_results?: unknown };
    const rawResults = Array.isArray(data.results) ? data.results : [];
    const results = rawResults.slice(0, MAX_RESULTS).flatMap((item): TinyFishResult[] => {
      if (!item || typeof item !== "object") return [];
      const row = item as Record<string, unknown>;
      const title = safeText(row.title, 240);
      const rawUrl = safeText(row.url, 2048);
      const snippet = safeText(row.snippet, 700);
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(rawUrl);
      } catch {
        return [];
      }
      if (parsedUrl.protocol !== "https:" || !title) return [];
      const siteName = safeText(row.site_name, 120) || parsedUrl.hostname;
      const date = safeText(row.date, 40);
      return [{ title, url: parsedUrl.toString(), snippet, siteName, ...(date ? { date } : {}) }];
    });

    const totalResults =
      typeof data.total_results === "number" && Number.isFinite(data.total_results)
        ? Math.max(0, Math.floor(data.total_results))
        : results.length;
    return { results, totalResults };
  },
});
