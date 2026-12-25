"use client";

import type { ReactElement } from "react";

type SwitchButtonProps = {
  checked: boolean;
  accessibleLabel: string;
  labels: ReactElement[] | string[];
  onChange: (checked: boolean) => void;
};

export default function SwitchButton({
  accessibleLabel,
  labels,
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
        {checked ? labels[1] : labels[0]}
      </span>
    </button>
  );
}
