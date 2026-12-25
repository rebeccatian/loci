import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import { scrapbooksApi } from "@/lib/api/scrapbooks";
import MemoryBrowser from "@/app/[slug]/components/memory-browser";
import QueryProvider from "../query-provider";
import ScrapbookActions from "./components/scrapbook-actions";
import ScrapbookAccessPage from "../scrapbook-access-page";

export default async function ScrapbookPage({
  slug,
  editMode,
}: {
  slug: string;
  editMode: boolean;
}) {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("sessionid")?.value;

  const scrapbook = await scrapbooksApi.lookup(
    slug,
    process.env.DJANGO_API_URL,
    sessionId,
  );

  if (!scrapbook) redirect(`/?missing=${encodeURIComponent(slug)}`);

  const hasAccess = editMode ? scrapbook.can_edit : scrapbook.can_view;
  if (!hasAccess) {
    return (
      <ScrapbookAccessPage
        initialAccess={scrapbook}
        initialEditMode={editMode}
      />
    );
  }

  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY ?? "";
  const googleMapsMapId =
    process.env.GOOGLE_MAPS_MAP_ID?.trim() || "DEMO_MAP_ID";

  return (
    <main className="map-page mt-4 flex min-h-0 min-w-0 flex-1 flex-col gap-4 px-6 pb-6 md:mt-6">
      <QueryProvider key={slug}>
        <MemoryBrowser
          editMode={editMode}
          apiKey={googleMapsApiKey}
          mapId={googleMapsMapId}
        >
          <ScrapbookActions scrapbook={scrapbook} editMode={editMode} />
        </MemoryBrowser>
      </QueryProvider>
    </main>
  );
}
