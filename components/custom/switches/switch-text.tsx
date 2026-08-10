'use client';

import type { ComponentProps, ReactElement } from "react";
import { useCallback, useState } from "react";
import { Switch } from "../../ui/switch";
import { Label } from "../../ui/label";
import { cn } from "@/lib/utils";

type SwitchButtonProps = Pick<ComponentProps<typeof Switch>, "checked" | "defaultChecked"> & {
  labels: ReactElement[] | string[];
  onChange?: (checked: boolean) => void;
  wrapperClassName?: string;
};

const SwitchButton =({labels, checked, defaultChecked, onChange, wrapperClassName}: SwitchButtonProps) => {
  const [uncontrolledChecked, setUncontrolledChecked] = useState(Boolean(defaultChecked));
  const isChecked = checked ?? uncontrolledChecked;

  const handleChange = useCallback((nextChecked: boolean) => {
    setUncontrolledChecked(nextChecked);
    onChange?.(nextChecked)
  }, [onChange]);

  return (
    <div className={cn("flex", "items-center", "gap-2", wrapperClassName)}>
      <Switch
          checked={checked}
          defaultChecked={defaultChecked}
          id="theme-switch"
          onCheckedChange={handleChange}
        />
        <Label htmlFor="theme-switch">{isChecked ? labels[1] : labels[0]}</Label>
    </div>
  )
}

export default SwitchButton;
