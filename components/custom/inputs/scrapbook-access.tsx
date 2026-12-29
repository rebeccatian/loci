import { ArrowRightIcon } from "@phosphor-icons/react";
import type { useScrapbookAccess } from "./use-scrapbook-access";
import FieldInput from "./field-input";
import SwitchButton from "../switches/switch-text";
import NumberInput from "./number-input";
import { Button } from "../../ui/button";
import { Field, FieldGroup, FieldLabel, FieldError } from "../../ui/field";
import { Spinner } from "@/components/ui/spinner";

type AccessFormProps = ReturnType<typeof useScrapbookAccess>["form"];

export default function ScrapbookAccess({
  isExisting,
  isPending,
  name,
  editMode,
  pin,
  onSubmit,
}: AccessFormProps) {
  const nameHint =
    "No spaces, just dashes. And only numbers and letters please.";
  const pinLabel =
    !isExisting || editMode.checked ? "Editor PIN" : "Private scrapbook PIN";
  const submitLabel = !isExisting
    ? "Create scrapbook"
    : editMode.checked
      ? "Edit scrapbook"
      : "View scrapbook";

  return (
    <form noValidate onSubmit={onSubmit}>
      <fieldset disabled={isPending}>
        <FieldGroup
          id="scrapbook-fields"
          className={isExisting ? undefined : "gap-6"}
        >
          <FieldInput
            isInvalid={name.isInvalid}
            id="scrapbook-name"
            maxLength={name.maxLength}
            value={name.value}
            onChange={name.onChange}
            label={
              isExisting
                ? "Enter your scrapbook name."
                : "Create a name for your scrapbook."
            }
            placeholder="for-u-and-i"
            description={isExisting ? undefined : nameHint}
            errorMessage={name.errorMessage ?? nameHint}
          />
          {isExisting && (
            <Field>
              <SwitchButton accessibleLabel="Edit mode" {...editMode} />
            </Field>
          )}
          {pin && (
            <Field>
              <FieldLabel htmlFor="passcode">{pinLabel}</FieldLabel>
              <NumberInput
                key={pinLabel}
                id="passcode"
                value={pin.value}
                onChange={pin.onChange}
                aria-invalid={Boolean(pin.error)}
                aria-describedby={pin.error ? "passcode-error" : undefined}
              />
              {!isExisting && (
                <p className="text-sm text-muted-foreground">
                  Something you can remember! You’ll need it to edit your
                  scrapbook on return.
                </p>
              )}
              {pin.error && (
                <FieldError id="passcode-error" role="alert">
                  {pin.error}
                </FieldError>
              )}
            </Field>
          )}
          <Field>
            <Button type="submit" variant="text" className="w-full">
              {submitLabel}
              {isPending ? <Spinner /> : <ArrowRightIcon />}
            </Button>
          </Field>
        </FieldGroup>
      </fieldset>
    </form>
  );
}
