"use client";

import type { ScrapbookLookup } from "@/lib/api/scrapbooks";
import { useAccessSync } from "../hooks/use-access-sync";
import PrivacySwitch from "./privacy-switch";
import ShareLinkButton from "./share-link-button";
import ForgetAccess from "./forget-access";

export default function ScrapbookActions({
  scrapbook,
  editMode,
}: {
  scrapbook: ScrapbookLookup;
  editMode: boolean;
}) {
  const { slug, is_private: isPrivate } = scrapbook;
  const { refreshAccess, forgetAccess } = useAccessSync(slug);

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-x-4 gap-y-1 bg-[url('/nature.jpg')] bg-cover px-3 py-2">
      {editMode && (
        <PrivacySwitch
          key={String(isPrivate)}
          slug={slug}
          isPrivate={isPrivate}
          onSaved={refreshAccess}
        />
      )}
      <ShareLinkButton slug={slug} editMode={editMode} isPrivate={isPrivate}>
        {editMode && (
          <ForgetAccess
            slug={slug}
            isPrivate={isPrivate}
            onForgotten={forgetAccess}
          />
        )}
      </ShareLinkButton>
    </div>
  );
}
