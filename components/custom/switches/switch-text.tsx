"use client";

import type { ReactNode } from "react";

type SwitchButtonProps = {
  checked: boolean;
  accessibleLabel: string;
  children?: ReactNode;
  onChange: (checked: boolean) => void;
};

export default function SwitchButton({
  accessibleLabel,
  children,
  checked,
  onChange,
}: SwitchButtonProps) {
  return (
    <button
      type="button"
      role="switch"
      className="scrapbook-switch flex w-fit items-center gap-2"
      aria-label={accessibleLabel}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span className="scrapbook-switch-track" aria-hidden="true" />
      <span
        className="text-xs font-semibold uppercase tracking-wide"
        aria-hidden="true"
      >
        {children ?? accessibleLabel}
      </span>
    </button>
  );
}
