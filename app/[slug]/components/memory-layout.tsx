import { useState, type ReactNode } from "react";
import Image from "next/image";
import hangingStars from "@/public/hanging-stars.png";
import { PlusIcon } from "@phosphor-icons/react";
import { DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type MemoryLayoutProps = {
  timeline: ReactNode;
  map: ReactNode;
  editMode: boolean;
  hasEntries: boolean;
};

export default function MemoryLayout({
  timeline,
  map,
  editMode,
  hasEntries,
}: MemoryLayoutProps) {
  const [view, setView] = useState("Map");
  return (
    <>
      <div className="flex gap-2 md:hidden">
        {["Map", "Entries"].map((name) => (
          <Button
            key={name}
            variant={view === name ? "default" : "outline"}
            aria-pressed={view === name}
            onClick={() => setView(name)}
          >
            {name}
          </Button>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 gap-4 md:grid-cols-[1fr_2fr]">
        <div
          className={`col-start-1 row-start-1 h-fit max-h-full min-w-0 overflow-y-auto ${view === "Map" ? "max-md:invisible" : ""}`}
        >
          <div className="bg-[url('/blue-plaid.jpg')] bg-size-[250px_auto] bg-center p-4 pb-8 md:bg-size-[368px_auto]">
            {timeline}
            {editMode && (
              <DialogTrigger
                render={
                  <Button
                    variant="link"
                    className="mb-3 w-full md:hidden mt-12 border bg-white"
                  />
                }
              >
                <PlusIcon aria-hidden="true" weight="bold" />
                {hasEntries ? "Add more entries" : "Create your first entry"}
              </DialogTrigger>
            )}
          </div>
          <Image
            className="pointer-events-none relative mx-auto -mt-10 w-37.5 h-auto -z-10"
            src={hangingStars}
            alt=""
            sizes="150px"
          />
        </div>
        <div
          className={`relative col-start-1 row-start-1 flex min-w-0 rounded-md bg-[url('/pink-and-green-plaid.jpg')] bg-size-[368px_auto] bg-center p-4 md:col-start-2 md:p-8 ${view === "Entries" ? "max-md:invisible" : ""}`}
        >
          {map}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 z-1 border-18 border-transparent [border-image:url('/lace-border.png')_114_104_round] md:inset-3"
          />
          <Image
            className="pointer-events-none absolute -top-5 -left-5 z-20 h-auto w-24 md:w-32"
            src="/dragon-fly.png"
            alt=""
            width={128}
            height={115}
          />
        </div>
      </div>
    </>
  );
}
