import { cn } from "@/lib/utils";

const tapePositions = {
  left: "left-0 -translate-x-1/4 -rotate-12",
  center: "left-1/2 -translate-x-1/2 -rotate-3",
  right: "right-0 translate-x-1/4 rotate-12",
};

export function Tape({
  position = "center",
  className,
}: {
  position?: keyof typeof tapePositions;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute -top-5 h-6 w-24 border border-amber-300/45 bg-amber-100/65 shadow-sm",
        tapePositions[position],
        className,
      )}
    />
  );
}
