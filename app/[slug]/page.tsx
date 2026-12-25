import ScrapbookPage from "./scrapbook-page";

export default async function Page({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  return <ScrapbookPage slug={slug} editMode={false} />;
}
