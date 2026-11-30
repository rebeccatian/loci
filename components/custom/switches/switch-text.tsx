'use client';

import type { ReactElement } from "react";
import { useId, useCallback, useState } from "react";

import { FieldLabel as Label } from "../../ui/field";
import { cn } from "@/lib/utils";

type SwitchButtonProps = {
  checked?: boolean;
  defaultChecked?: boolean;
  accessibleLabel: string;
  labels: ReactElement[] | string[];
  onChange?: (checked: boolean) => void;
  wrapperClassName?: string;
};

const SwitchButton =({accessibleLabel, labels, checked, defaultChecked, onChange, wrapperClassName}: SwitchButtonProps) => {
  const id = useId();
  const [uncontrolledChecked, setUncontrolledChecked] = useState(Boolean(defaultChecked));
  const isChecked = checked ?? uncontrolledChecked;

  const handleChange = useCallback((nextChecked: boolean) => {
    setUncontrolledChecked(nextChecked);
    onChange?.(nextChecked)
  }, [onChange]);

  return (
    <div className={cn("flex", "items-center", "gap-2", wrapperClassName)}>
      <input
        type="checkbox"
        role="switch"
        className="scrapbook-switch"
        id={id}
        aria-label={accessibleLabel}
        checked={isChecked}
        onChange={(event) => handleChange(event.target.checked)}
      />
        <Label htmlFor={id}>{isChecked ? labels[1] : labels[0]}</Label>
    </div>
  )
}

export default SwitchButton;
