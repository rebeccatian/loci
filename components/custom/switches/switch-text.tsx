'use client';

import type { ComponentProps, ReactElement } from "react";
import { useState } from "react";
import { Switch } from "../../ui/switch";
import { Label } from "../../ui/label";
import { cn } from "@/lib/utils";

type SwitchButtonProps = Pick<ComponentProps<typeof Switch>, "defaultChecked"> & {
  labels: ReactElement[] | string[];
  onChange?: (checked: boolean) => void;
  wrapperClassName?: string;
};

const SwitchButton =({labels, defaultChecked, onChange, wrapperClassName}: SwitchButtonProps) => {
  const [selected, setSelected] = useState<string | ReactElement>(defaultChecked ? labels[1] : labels[0]);

  const handleChange = (checked: boolean) => {
    const newSelected = checked ? labels[1] : labels[0];
    setSelected(newSelected);
    if (onChange) {
      onChange(checked)
    }
  };
  return (
    <div className={cn("flex", "items-center", "gap-2", wrapperClassName)}>
      <Switch
          defaultChecked={defaultChecked}
          id="theme-switch"
          onCheckedChange={handleChange}
        />
        <Label htmlFor="theme-switch">{selected}</Label>
    </div>
  )
}

export default SwitchButton;
