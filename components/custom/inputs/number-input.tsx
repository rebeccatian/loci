import type { ComponentProps } from "react";
import { MinusIcon, PlusIcon } from "@phosphor-icons/react";

import { Button } from "../../ui/button";
import { Input } from "../../ui/input";

const MIN_VALUE = 0;
const MAX_VALUE = 9;

type NumberInputProps = Pick<
  ComponentProps<typeof Input>,
  "id" | "value"
> & {
  onChange: (value: number) => void;
};

const NumberInput = ({
  onChange,
  id,
  value
} : NumberInputProps) => {
  const numericValue = Number(value) || MIN_VALUE;

  const updateValue = (newValue: number) => {
    onChange(Math.min(Math.max(newValue, MIN_VALUE), MAX_VALUE));
  };

  return (
    <div className="flex gap-4 items-center">
      <div className="flex flex-col items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          disabled={numericValue >= MAX_VALUE}
          aria-label="Increase"
          aria-controls={id}
          onClick={() => updateValue(numericValue + 1)}
        >
          <PlusIcon />
        </Button>
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={MIN_VALUE}
          max={MAX_VALUE}
          value={numericValue}
          required
          className="w-10 border border-accent p-2 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          onChange={(event) => updateValue(event.target.valueAsNumber || MIN_VALUE)}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          disabled={numericValue <= MIN_VALUE}
          aria-label="Decrease"
          aria-controls={id}
          onClick={() => updateValue(numericValue - 1)}
        >
          <MinusIcon />
        </Button>
      </div>
    </div>
  );
};

export default NumberInput;
