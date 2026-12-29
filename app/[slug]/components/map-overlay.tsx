import Image from "next/image";
import { PlusIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";

type MapOverlayProps = {
  editMode: boolean;
  showWelcome: boolean;
  error?: string;
};

export default function MapOverlay({
  editMode,
  showWelcome,
  error,
}: MapOverlayProps) {
  return (
    <>
      {showWelcome ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center-safe overflow-y-auto bg-black/65 px-2 pt-4 pb-2">
          <div className="pointer-events-none relative z-10 -mb-5 aspect-828/260 w-52 max-w-full shrink-0 sm:-mb-7 sm:w-72">
            <Image
              className="absolute top-1/2 h-auto w-full -translate-y-1/2 motion-safe:animate-[bunny-bounce_1.6s_ease-in-out_infinite]"
              src="/bunnies.png"
              alt=""
              width={288}
              height={278}
            />
          </div>
          <div className="relative isolate aspect-7/4 w-full max-w-md shrink-0">
            <div className="absolute top-[20%] right-[30%] bottom-[16%] left-[21%] flex flex-col items-center justify-center gap-0.5 bg-white px-1 py-0.5 text-center sm:gap-2 sm:px-6 sm:pt-1 sm:pb-5">
              {editMode ? (
                <DialogTrigger
                  render={
                    <Button
                      variant="ghost"
                      className="min-h-8 px-2 py-1 sm:min-h-10 sm:text-lg italic underline mx-2 rounded-sm hover:border"
                    />
                  }
                >
                  Create your first entry
                </DialogTrigger>
              ) : (
                <p className="px-6 text-sm sm:text-base">
                  No entries for this scrapbook yet! And sadly you are in
                  read-only mode.
                </p>
              )}
            </div>
            <Image
              className="pointer-events-none z-1 object-contain"
              src="/camera.png"
              alt=""
              fill
              sizes="(min-width: 640px) 448px, 100vw"
            />
          </div>
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-x-6 top-6 z-20 flex flex-col items-start gap-3">
        {editMode && !showWelcome && (
          <DialogTrigger
            render={
              <Button
                size="icon-lg"
                id="add-memory"
                className="pointer-events-auto rounded-full hover:bg-primary/90"
                aria-label="Add memory"
              >
                <PlusIcon aria-hidden="true" className="size-6" weight="bold" />
              </Button>
            }
          />
        )}
        {error && (
          <div
            role="alert"
            className="pointer-events-auto w-full border border-border bg-background px-4 py-3 text-sm text-foreground shadow-sm"
          >
            {error}
          </div>
        )}
      </div>
    </>
  );
}
