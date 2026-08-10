'use client';

import type { ComponentProps, ReactElement } from "react";
import { useCallback, useState } from "react";
import { Switch } from "../../ui/switch";
import { Label } from "../../ui/label";
import { cn } from "@/lib/utils";

type SwitchButtonProps = Pick<ComponentProps<typeof Switch>, "defaultChecked"> & {
  labels: ReactElement[] | string[];
  onChange?: (checked: boolean) => void;
  wrapperClassName?: string;
};

const SwitchButton =({labels, defaultChecked, onChange, wrapperClassName}: SwitchButtonProps) => {
  const [checked, setChecked] = useState(Boolean(defaultChecked));

  const handleChange = useCallback((nextChecked: boolean) => {
    setChecked(nextChecked);
    onChange?.(nextChecked)
  }, [onChange]);

  return (
    <div className={cn("flex", "items-center", "gap-2", wrapperClassName)}>
      <Switch
          defaultChecked={defaultChecked}
          id="theme-switch"
          onCheckedChange={handleChange}
        />
        <Label htmlFor="theme-switch">{checked ? labels[1] : labels[0]}</Label>
    </div>
  )
}

export default SwitchButton;
