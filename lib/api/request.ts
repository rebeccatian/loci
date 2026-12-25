async function getCsrfToken(): Promise<string> {
  const response = await fetch("/api/csrf", {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to retrieve CSRF token.");
  }

  const data = await response.json();

  return data.csrfToken;
}

export async function apiRequest(url: string, options: RequestInit = {}) {
  const method = options.method?.toUpperCase() ?? "GET";
  const headers = new Headers(options.headers);

  const requiresCsrf = ["POST", "PUT", "PATCH", "DELETE"].includes(method);

  if (requiresCsrf) {
    headers.set("X-CSRFToken", await getCsrfToken());
  }

  return fetch(url, {
    ...options,
    headers,
    mode: "same-origin",
  });
}
