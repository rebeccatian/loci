"use client";

import type { ComponentProps } from "react";
import {
  Field,
  FieldDescription,
  FieldLabel,
  FieldError,
  Input,
} from "../../ui/field";

type FieldInputProps = Pick<
  ComponentProps<typeof Input>,
  "id" | "value" | "placeholder" | "maxLength"
> & {
  onChange: (value: string) => void;
  label?: string;
  description?: string;
  isInvalid?: boolean;
  errorMessage?: string;
};

const FieldInput = ({
  onChange,
  id,
  label,
  description,
  isInvalid,
  errorMessage,
  ...props
}: FieldInputProps) => {
  const hint = isInvalid ? errorMessage : description;
  const Hint = isInvalid ? FieldError : FieldDescription;
  const hintId = id && hint ? `${id}-hint` : undefined;

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        autoComplete="off"
        aria-invalid={isInvalid}
        aria-describedby={hintId}
        id={id}
        onChange={(event) => onChange(event.currentTarget.value)}
        {...props}
      />
      {hint && <Hint id={hintId}>{hint}</Hint>}
    </Field>
  );
};

export default FieldInput;
