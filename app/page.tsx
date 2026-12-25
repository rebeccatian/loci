import ScrapbookAccessPage from "@/app/scrapbook-access-page";

type HomeProps = {
  searchParams: Promise<{
    missing?: string | string[];
  }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const { missing } = await searchParams;
  // accounting for /?missing=chicago&missing=seattle which next would interpret into []
  const missingSlug = typeof missing === "string" ? missing : undefined;

  return <ScrapbookAccessPage missingSlug={missingSlug} />;
}
