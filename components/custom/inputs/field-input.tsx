'use client';

import type { ChangeEvent, ComponentProps } from "react";
import { Field, FieldDescription, FieldLabel, FieldError } from "../../ui/field";
import { Input } from "../../ui/field";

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
        className="p-2"
        autoComplete="off"
        aria-invalid={isInvalid}
        aria-describedby={id && (description || errorMessage) ? `${id}-hint` : undefined}
        id={id}
        value={value}
        placeholder={placeholder}
        required={required}
        onChange={handleChange}
      />
      {isInvalid ? <FieldError id={`${id}-hint`}>{errorMessage}</FieldError> : <FieldDescription id={`${id}-hint`}>{description}</FieldDescription>}
    </Field>
  )
}

export default FieldInput;
