"use client";

import { useContext, useEffect } from "react";
import Image from "next/image";
import { Toast } from "@base-ui/react/toast";
import bow from "@/public/bow.png";
import hangingStars from "@/public/hanging-stars.png";
import LogInButton from "@/components/custom/inputs/log-in-button";
import ScrapbookAccess from "@/components/custom/inputs/scrapbook-access";
import {
  useScrapbookAccess,
  type AccessOptions,
} from "@/components/custom/inputs/use-scrapbook-access";
import { Card } from "@/components/ui/card";
import { Tape } from "@/components/ui/tape";
import { Toaster } from "@/components/ui/toast";
import PageReveal, { PageLoading } from "./page-reveal";
import QueryProvider from "./query-provider";

export default function ScrapbookAccessPage(options: AccessOptions) {
  return (
    <PageReveal>
      <div className="relative isolate flex w-full flex-1 flex-col items-center overflow-x-clip pt-6">
        <Image
          className="absolute translate-x-1/4 -top-20 left-10 -z-5 hidden w-50 h-auto lg:block"
          src={hangingStars}
          alt=""
          sizes="200px"
        />
        <Image
          className="absolute translate-x-1/4 -top-20 right-20 -z-5 hidden w-50 h-auto lg:block -scale-x-100"
          src={hangingStars}
          alt=""
          sizes="200px"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-2/3 bg-[url('/plaid.jpg')] bg-cover bg-center [clip-path:polygon(0_0,100%_0,100%_88%,0_100%)] lg:[clip-path:polygon(0_0,100%_0,100%_80%,0_100%)]"
        />
        <QueryProvider>
          <Toast.Provider timeout={5000} limit={1}>
            <Toaster />
            <AccessPanel
              key={options.initialAccess?.slug ?? options.missingSlug}
              {...options}
            />
          </Toast.Provider>
        </QueryProvider>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 rotate-180 bg-[url('/textured-paper.jpg')] bg-cover bg-center"
        />
        <Image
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

function AccessPanel(options: AccessOptions) {
  const { handleModeChange, form } = useScrapbookAccess(options);
  const { missingSlug } = options;
  const pageLoading = useContext(PageLoading);
  const toastManager = Toast.useToastManager();

  useEffect(() => {
    if (pageLoading || !missingSlug) return;

    const url = new URL(window.location.href);
    if (!url.searchParams.has("missing")) return;

    toastManager.add({
      title:
        "Oops the scrapbook you want to access doesn't exist... Create it now!",
    });

    url.searchParams.delete("missing");
    // replaceState() cleans up the URL while preserving the form's local state
    window.history.replaceState(null, "", url);
  }, [missingSlug, pageLoading, toastManager]);

  return (
    <>
      <div className="relative flex max-w-full flex-col items-start">
        <div className="relative isolate mx-8 mt-8">
          <Card
            className="relative border-14 border-pink-200"
            contentClassName="flex flex-col gap-2 pr-6 lg:pr-12"
          >
            <Image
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

        <div className="relative isolate mt-8 grid max-w-full grid-cols-[minmax(0,3rem)_auto_minmax(0,3rem)]">
          <Card
            className="col-start-2 border-0 bg-[url('/woods.jpg')] bg-cover bg-center p-6 sm:w-md"
            contentClassName="relative"
          >
            <Image
              className="absolute -top-8 -left-14 z-10"
              src="/star.png"
              alt=""
              width={64}
              height={64}
            />
            <Image
              className="absolute top-2 -left-10 z-10"
              src="/star.png"
              alt=""
              width={64}
              height={64}
            />
            <ScrapbookAccess {...form} />
          </Card>
        </div>
      </div>
      <Card
        className="relative mt-10 mb-6 mr-10 self-end border-0 lg:absolute lg:right-10 lg:bottom-10 lg:m-0"
        contentClassName="p-4"
      >
        <Tape />
        <LogInButton isExisting={form.isExisting} onClick={handleModeChange} />
      </Card>
    </>
  );
}
