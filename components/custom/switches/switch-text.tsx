"use client";

import type { ReactElement } from "react";
import { useState } from "react";

type SwitchButtonProps = {
  checked?: boolean;
  accessibleLabel: string;
  labels: ReactElement[] | string[];
  onChange?: (checked: boolean) => void;
};

const SwitchButton = ({
  accessibleLabel,
  labels,
  checked,
  onChange,
}: SwitchButtonProps) => {
  const [uncontrolledChecked, setUncontrolledChecked] = useState(false);
  const isChecked = checked ?? uncontrolledChecked;

  function toggle() {
    const nextChecked = !isChecked;
    setUncontrolledChecked(nextChecked);
    onChange?.(nextChecked);
  }

  return (
    <button
      type="button"
      role="switch"
      className="scrapbook-switch flex w-fit items-center gap-2"
      aria-label={accessibleLabel}
      aria-checked={isChecked}
      onClick={toggle}
    >
      <span className="scrapbook-switch-track" aria-hidden="true" />
      <span
        className="text-xs font-semibold uppercase tracking-wide"
        aria-hidden="true"
      >
        {isChecked ? labels[1] : labels[0]}
      </span>
    </button>
  );
};

export default SwitchButton;
