import { apiRequest } from "./request";

const endpoint = "/api/scrapbooks";

export type Scrapbook = {
  id: number;
  slug: string;
  created_at: string;
};

export type ScrapbookLookup = {
  slug: string;
  is_unlocked: boolean;
};

export type CreateScrapbookRequest = Pick<Scrapbook, "slug"> & {
  passcode?: string;
};

export type UnlockScrapbookRequest = Required<CreateScrapbookRequest>;

export const scrapbooksApi = {
  async create(data: CreateScrapbookRequest): Promise<Scrapbook> {
    const response = await apiRequest(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const body = await response.json().catch(() => null);

      throw new Error(
        body?.slug?.[0] ??
          body?.detail ??
          body?.passcode ??
          "Unable to create scrapbook.",
      );
    }

    return response.json();
  },

  async lookup(
    slug: string,
    baseUrl = "",
    sessionId?: string,
  ): Promise<ScrapbookLookup | null> {
    const response = await fetch(
      `${baseUrl}${endpoint}/${encodeURIComponent(slug)}`,
      {
        cache: "no-store",
        headers: sessionId ? { Cookie: `sessionid=${sessionId}` } : undefined,
      },
    );

    // will handle nonexistent entry error on the frontend
    if (response.status === 404) return null;

    if (!response.ok) {
      throw new Error("Connection error.");
    }

    return response.json();
  },

  async unlock({
    slug,
    passcode,
  }: UnlockScrapbookRequest): Promise<ScrapbookLookup> {
    const response = await apiRequest(
      `${endpoint}/${encodeURIComponent(slug)}/unlock`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      },
    );

    if (!response.ok) {
      if (response.status === 429) throw new Error("RATE_LIMITED");
      if (response.status === 400) throw new Error("INVALID_PIN");

      throw new Error("UNLOCK_FAILED");
    }

    return response.json();
  },
};
