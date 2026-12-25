import { apiRequest } from "./request";

const endpoint = "/api/scrapbooks";

export type Scrapbook = {
  id: number;
  slug: string;
  created_at: string;
};

export type ScrapbookLookup = {
  slug: string;
  is_private: boolean;
  can_view: boolean;
  can_edit: boolean;
};

export type CreateScrapbookRequest = Pick<Scrapbook, "slug"> & {
  editor_pin: string;
};

export type UnlockScrapbookRequest = Pick<Scrapbook, "slug"> & {
  role: "viewer" | "editor";
  passcode: string;
};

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
          body?.editor_pin?.[0] ??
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

  async lock(slug: string) {
    const response = await apiRequest(
      `${endpoint}/${encodeURIComponent(slug)}/lock`,
      {
        method: "POST",
      },
    );
    if (!response.ok)
      throw new Error(
        "Couldn’t clear saved access in this browser. Try again.",
      );
  },

  async setPrivacy(
    slug: string,
    viewerPin: string | null,
  ): Promise<ScrapbookLookup> {
    const response = await apiRequest(
      `${endpoint}/${encodeURIComponent(slug)}/privacy`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ viewer_pin: viewerPin }),
      },
    );
    if (!response.ok) {
      if (response.status === 400)
        throw new Error(
          "Choose a four-digit PIN different from the editor PIN.",
        );
      if (response.status === 403)
        throw new Error("Refresh the page to verify your editing access.");
      throw new Error("Unable to update privacy. Try again.");
    }
    return response.json();
  },

  async unlock({
    slug,
    role,
    passcode,
  }: UnlockScrapbookRequest): Promise<ScrapbookLookup> {
    const response = await apiRequest(
      `${endpoint}/${encodeURIComponent(slug)}/unlock`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, passcode }),
      },
    );

    if (!response.ok) {
      if (response.status === 404) throw new Error("NOT_FOUND");
      if (response.status === 429) throw new Error("RATE_LIMITED");
      if (response.status === 400) throw new Error("INVALID_PIN");

      throw new Error("UNLOCK_FAILED");
    }

    return response.json();
  },
};
