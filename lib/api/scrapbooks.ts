const endpoint = '/api/scrapbooks';

export type Scrapbook = {
  id: number
  slug: string
  created_at: string
}

export const scrapbooksApi = {
  async create(slug: string): Promise<Scrapbook> {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json'},
      body: JSON.stringify({ slug })
    })

    if (!response.ok) {
      const body = await response.json().catch(() => null)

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
        body?.slug?.[0] ??
        body?.detail ??
        'Unable to create scrapbook.'
      )
    }

    return response.json()
  }
}