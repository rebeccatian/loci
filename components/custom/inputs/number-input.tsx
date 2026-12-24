import { OTPField } from "@base-ui/react/otp-field";
import type { ComponentProps } from "react";

import { Input } from "../../ui/field";

export const PASSCODE_LENGTH = 4;

const digitPositions = Array.from(
  { length: PASSCODE_LENGTH },
  (_, index) => index,
);

type NumberInputProps = Pick<
  ComponentProps<typeof Input>,
  "id" | "aria-describedby" | "aria-invalid"
> & {
  value: string;
  onChange: (value: string) => void;
};

export default function NumberInput({
  "aria-invalid": isInvalid,
  onChange,
  ...fieldProps
}: NumberInputProps) {
  return (
    <OTPField.Root
      {...fieldProps}
      length={PASSCODE_LENGTH}
      validationType="numeric"
      autoComplete="off"
      required
      onValueChange={onChange}
      className="flex gap-4"
    >
      {digitPositions.map((index) => (
        <OTPField.Input
          key={index}
          render={<Input />}
          aria-invalid={isInvalid}
          aria-label={
            index === 0
              ? undefined
              : `PIN digit ${index + 1} of ${PASSCODE_LENGTH}`
          }
          className="w-10 text-center"
        />
      ))}
    </OTPField.Root>
  );
}
