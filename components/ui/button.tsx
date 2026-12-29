import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const variants = {
  default: "bg-primary text-primary-foreground",
  outline: "border hover:bg-muted",
  ghost: "",
  text: "justify-start px-0 text-foreground underline-offset-4 hover:underline",
  link: "text-primary underline underline-offset-4",
};

const sizes = {
  default: "min-h-10 px-4",
  "icon-lg": "size-14",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

export function Button({
  variant = "default",
  size = "default",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wide disabled:opacity-50",
        sizes[size],
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
