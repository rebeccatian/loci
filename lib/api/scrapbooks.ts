const endpoint = "/api/scrapbooks";

export type Scrapbook = {
  id: number;
  slug: string;
  created_at: string;
};

export type ScrapbookLookup = {
  slug: string;
  is_locked: boolean;
};

export const scrapbooksApi = {
  async create(slug: string): Promise<Scrapbook> {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });

    if (!response.ok) {
      const body = await response.json().catch(() => null);

      throw new Error(
        // django returns errors in an array like this
        /**
         *
         {
            "slug": [
              "Scrapbook with this slug already exists."
            ]
          }
         */
        body?.slug?.[0] ?? body?.detail ?? "Unable to create scrapbook.",
      );
    }

    return response.json();
  },

  async lookup(slug: string, baseUrl = ""): Promise<ScrapbookLookup | null> {
    const response = await fetch(
      `${baseUrl}${endpoint}/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );

    // will handle nonexistent entry error on the frontend
    if (response.status === 404) return null;

    if (!response.ok) {
      throw new Error("Connection error.");
    }

    return response.json();
  },
};
