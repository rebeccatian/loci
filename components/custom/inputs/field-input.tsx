'use client';

import type { ChangeEvent, ComponentProps } from "react";
import { Field, FieldDescription, FieldLabel, FieldError } from "../../ui/field";
import { Input } from "../../ui/input";

type FieldInputProps = Pick<
  ComponentProps<typeof Input>,
  "id" | "value" | "placeholder" | "required"
> & {
  onChange: (value: string) => void;
  label?: string;
  description?: string;
  isInvalid?: boolean;
  errorMessage?: string;
};

const FieldInput = ({
  value,
  onChange,
  id,
  label,
  description,
  placeholder,
  required,
  isInvalid,
  errorMessage
}: FieldInputProps) => {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
  };

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={id}>
        {label}
      </FieldLabel>
      <Input
        className="border border-accent p-2"
        autoComplete="off"
        aria-invalid={isInvalid}
        id={id}
        value={value}
        placeholder={placeholder}
        required={required}
        onChange={handleChange}
      />
      <FieldDescription>{description}</FieldDescription>
      {isInvalid && <FieldError>{errorMessage}</FieldError>}
    </Field>
  )
}

export default FieldInput;
