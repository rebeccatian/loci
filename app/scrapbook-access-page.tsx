import type { ScrapbookLookup } from "@/lib/api/scrapbooks";
import Image from "next/image";
import bow from "@/public/bow.png";
import hangingStars from "@/public/hanging-stars.png";
import { Toast } from "@base-ui/react/toast";

import ScrapbookAccess from "@/components/custom/inputs/scrapbook-access";
import PageReveal from "./page-reveal";
import QueryProvider from "./query-provider";

import { Toaster } from "@/components/ui/toast";
import { Card } from "@/components/ui/card";

type ScrapbookAccessPageProps = {
  missingSlug?: string;
  initialAccess?: ScrapbookLookup;
  initialEditMode?: boolean;
};

export default function ScrapbookAccessPage({
  missingSlug,
  initialAccess,
  initialEditMode,
}: ScrapbookAccessPageProps) {
  return (
    <PageReveal>
      <div className="relative isolate flex w-full flex-1 flex-col items-center overflow-x-clip pt-6">
        <Image
          data-page-image
          className="absolute translate-x-1/4 -top-20 left-10 -z-5 hidden w-[200px] h-auto lg:block"
          src={hangingStars}
          alt=""
          sizes="200px"
        />
        <Image
          data-page-image
          className="absolute translate-x-1/4 -top-20 right-20 -z-5 hidden w-[200px] h-auto lg:block -scale-x-100"
          src={hangingStars}
          alt=""
          sizes="200px"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-2/3 bg-[url('/plaid.svg')] bg-cover bg-center [clip-path:polygon(0_0,100%_0,100%_88%,0_100%)] lg:[clip-path:polygon(0_0,100%_0,100%_80%,0_100%)]"
        />
        <QueryProvider>
          <Toast.Provider timeout={5000} limit={1}>
            <Toaster position="top" />
            <ScrapbookAccess
              key={initialAccess?.slug ?? missingSlug}
              missingSlug={missingSlug}
              initialAccess={initialAccess}
              initialEditMode={initialEditMode}
            >
              <div className="relative isolate mx-8 mt-8">
                <Card
                  className="relative border-14 border-pink-200"
                  contentClassName="flex flex-col gap-2 pr-6 lg:pr-12"
                >
                  <Image
                    data-page-image
                    aria-hidden
                    className="absolute translate-x-1/4 -right-1 -top-10 z-10 w-[90px] h-auto"
                    src={bow}
                    alt=""
                    sizes="90px"
                  />
                  <h2 className="text-xl lg:text-2xl">Welcome to Loci</h2>
                  <h3 className="font-light text-center">
                    Your digital map of memories.
                  </h3>
                </Card>
              </div>
            </ScrapbookAccess>
          </Toast.Provider>
        </QueryProvider>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 rotate-180 bg-[url('/textured-paper.jpg')] bg-cover bg-center"
        />
        <Image
          data-page-image
          aria-hidden
          className="absolute bottom-10 right-4 -z-10 h-auto lg:right-10 lg:translate-x-1/4"
          src="/flowers.png"
          alt=""
          width={200}
          height={280}
        />
      </div>
    </PageReveal>
  );
}
