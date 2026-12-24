import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type CardProps = ComponentProps<"div"> & { contentClassName?: string };

export function Card({
  className,
  contentClassName,
  children,
  ...props
}: CardProps) {
  return (
    <div className={cn("border-12 shadow-xl", className)} {...props}>
      <div
        className={cn(
          "bg-amber-50 p-6 shadow-[0_4px_6px_-1px_rgb(0_0_0/0.50)]",
          contentClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
