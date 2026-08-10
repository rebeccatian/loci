import type { ChangeEvent, ComponentProps, KeyboardEvent } from "react";
import { TriangleIcon } from "@phosphor-icons/react";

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

  const incrementValue = () => {
    updateValue(numericValue >= MAX_VALUE ? MIN_VALUE : numericValue + 1);
  };

  const decrementValue = () => {
    updateValue(numericValue <= MIN_VALUE ? MAX_VALUE : numericValue - 1);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextDigit = event.currentTarget.value.replace(/\D/g, "").at(-1);
    updateValue(nextDigit ? Number(nextDigit) : MIN_VALUE);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      updateValue(Number(event.key));
      return;
    }

    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      updateValue(MIN_VALUE);
    }
  };

  return (
    <div className="flex gap-4 items-center">
      <div className="flex flex-col items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Decrement"
          aria-controls={id}
          onClick={decrementValue}
        >
          <TriangleIcon />
        </Button>
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]"
          maxLength={1}
          value={String(numericValue)}
          required
          className="w-10 border border-accent p-2 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          onFocus={(event) => event.currentTarget.select()}
          onKeyDown={handleKeyDown}
          onChange={handleInputChange}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Increase"
          aria-controls={id}
          onClick={incrementValue}
          className="rotate-180"
        >
          <TriangleIcon />
        </Button>
      </div>
    </div>
  );
};

export default NumberInput;
