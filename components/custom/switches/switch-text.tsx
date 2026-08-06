'use client';

import type { ComponentProps } from "react";
import { useState } from "react";
import { Switch } from "../../ui/switch";
import { Label } from "../../ui/label";
import { cn } from "@/lib/utils";

type SwitchTextProps = Pick<ComponentProps<typeof Switch>, "defaultChecked"> & {
  choices: string[];
  onChange?: (selected: string) => void;
  wrapperClassName?: string;
};

const SwitchText =({choices, defaultChecked, onChange, wrapperClassName}: SwitchTextProps) => {
  const [selected, setSelected] = useState<string>(defaultChecked ? choices[1] : choices[0]);

  const handleChange = (checked: boolean) => {
    const newSelected = checked ? choices[1] : choices[0];
    setSelected(newSelected);
    if (onChange) {
      onChange(newSelected);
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

export default SwitchText;
