import { v } from "convex/values";
import { action } from "./_generated/server";
import { requireOwner } from "./auth";

const AIRTABLE_API = "https://api.airtable.com/v0";

// Read-only connectivity check. It deliberately returns only a count and
// never returns Airtable record contents or the token to the caller.
export const verifyReadAccess = action({
  args: {
    baseId: v.string(),
    tableId: v.string(),
    serviceKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireOwner(ctx, args.serviceKey);

    const token = process.env.AIRTABLE_TOKEN?.trim();
    if (!token) {
      throw new Error("Airtable is not configured: AIRTABLE_TOKEN is missing from this Convex deployment");
    }

    const baseId = args.baseId.trim();
    const tableId = args.tableId.trim();
    if (!baseId || !tableId || baseId.length > 128 || tableId.length > 256) {
      throw new Error("A valid Airtable base ID and table ID or table name are required");
    }

    const url = new URL(
      `${AIRTABLE_API}${encodeURIComponent(baseId)}/${encodeURIComponent(tableId)}`,
    );
    url.searchParams.set("maxRecords", "1");
    url.searchParams.set("pageSize", "1");

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    if (response.status === 401) {
      throw new Error("Airtable rejected AIRTABLE_TOKEN (401). Check the token and its status.");
    }
    if (response.status === 403) {
      throw new Error("Airtable denied access (403). Check the token's data.records:read scope and base access.");
    }
    if (response.status === 404) {
      throw new Error("Airtable base or table was not found (404). Check the base ID and table ID/name.");
    }
    if (response.status === 429) {
      throw new Error("Airtable rate limit reached (429). Wait briefly and retry.");
    }
    if (!response.ok) {
      throw new Error(`Airtable read check failed (HTTP ${response.status}).`);
    }

    const data = (await response.json()) as { records?: unknown[] };
    return {
      ok: true as const,
      operation: "read-only",
      recordsReturned: data.records?.length ?? 0,
      baseId,
      tableId,
    };
  },
});
