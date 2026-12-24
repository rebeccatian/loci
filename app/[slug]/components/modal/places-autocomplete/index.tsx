"use client";

import { Combobox } from "@base-ui/react/combobox";
import { useId, useState } from "react";

import { Field, FieldError, FieldLabel, Input } from "@/components/ui/field";
import type { GooglePlacePrediction } from "@/lib/google-maps";
import {
  type PlaceAutocompleteOptions,
  predictionLabel,
  usePlaceAutocomplete,
} from "./use-place-autocomplete";

type PlaceAutocompleteInputProps = PlaceAutocompleteOptions & {
  label: string;
  autoFocus?: boolean;
};

export default function PlaceAutocompleteInput({
  label,
  autoFocus,
  ...options
}: PlaceAutocompleteInputProps) {
  const id = useId();
  const [suggestionsRequested, setSuggestionsRequested] = useState(false);
  const {
    input,
    error,
    resolving,
    showSuggestions,
    predictions,
    suggestionMessage,
    changeInput,
    clearSuggestions,
    selectPlace,
    validateInput,
  } = usePlaceAutocomplete({ ...options, suggestionsRequested });

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Combobox.Root<GooglePlacePrediction>
        items={predictions}
        filter={null}
        itemToStringLabel={predictionLabel}
        inputValue={input}
        value={null}
        open={showSuggestions}
        onOpenChange={(nextOpen) => {
          setSuggestionsRequested(nextOpen);
          if (!nextOpen) clearSuggestions();
        }}
        onInputValueChange={(value, details) => {
          if (details.reason !== "input-change") return;

          changeInput(value);
          setSuggestionsRequested(true);
        }}
        onValueChange={(prediction) => {
          if (prediction) void selectPlace(prediction);
        }}
      >
        <Combobox.Input
          render={<Input />}
          id={id}
          required={options.required}
          placeholder="New York, NY"
          autoFocus={autoFocus}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onBlur={validateInput}
        />
        <Combobox.Portal>
          <Combobox.Positioner
            align="start"
            sideOffset={4}
            className="z-60 w-(--anchor-width)"
          >
            <Combobox.Popup className="flex max-h-[min(15rem,var(--available-height))] flex-col border border-border bg-popover text-popover-foreground shadow-lg">
              <Combobox.Status className="text-sm text-muted-foreground not-empty:px-3 not-empty:py-2">
                {suggestionMessage}
              </Combobox.Status>
              <Combobox.List className="min-h-0 overflow-y-auto overscroll-contain">
                {(prediction: GooglePlacePrediction) => (
                  <Combobox.Item
                    key={prediction.placeId}
                    value={prediction}
                    className="cursor-pointer px-3 py-2 text-sm data-highlighted:bg-muted"
                  >
                    {predictionLabel(prediction)}
                  </Combobox.Item>
                )}
              </Combobox.List>
              {predictions.length > 0 && (
                <div
                  translate="no"
                  className="shrink-0 border-t border-border px-3 py-1 text-end text-xs whitespace-nowrap text-[#5e5e5e]"
                >
                  Google Maps
                </div>
              )}
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      <div role="status" className="sr-only">
        {resolving ? "Loading selected place…" : ""}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  );
}
