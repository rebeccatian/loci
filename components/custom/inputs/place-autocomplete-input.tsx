"use client";

import { useEffect, useRef, useState } from "react";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  type GooglePlaceAutocompleteElement,
  type GooglePlaceSelectEvent,
  loadPlacesLibrary,
} from "@/lib/google-maps";

type PlaceAutocompleteInputProps = {
  apiKey: string;
  onChange: (value: string) => void;
  onPlaceSelect?: (place: {
    label: string;
    placeId: string;
    location: {
      lat: number;
      lng: number;
    };
  }) => void;
  onValidChange?: (isValid: boolean) => void;
  id?: string;
  label?: string;
  placeholder?: string;
  initialValue?: string;
  autoFocus?: boolean;
  required?: boolean;
};

const hasLetterOrNumber = /[\p{L}\p{N}]/u;
const placeFields = ["id", "displayName", "formattedAddress", "location"];

type PlaceAutocompleteCallbacks = Pick<
  PlaceAutocompleteInputProps,
  "onChange" | "onPlaceSelect" | "onValidChange"
>;

function getInputValue(event: Event) {
  return (event.target as GooglePlaceAutocompleteElement).value ?? "";
}

export default function PlaceAutocompleteInput({
  apiKey,
  onChange,
  onPlaceSelect,
  onValidChange,
  id = "place-input",
  label,
  placeholder = "New York, NY",
  initialValue = "",
  autoFocus,
  required,
}: PlaceAutocompleteInputProps) {
  const autocompleteContainerRef = useRef<HTMLDivElement>(null);
  const initialValueRef = useRef(initialValue);
  const callbacksRef = useRef<PlaceAutocompleteCallbacks>({
    onChange,
    onPlaceSelect,
    onValidChange,
  });
  const [error, setError] = useState<string | undefined>();
  const visibleError = apiKey ? error : "Google Maps API key is missing.";

  useEffect(() => {
    callbacksRef.current = {
      onChange,
      onPlaceSelect,
      onValidChange,
    };
  }, [onChange, onPlaceSelect, onValidChange]);

  useEffect(() => {
    let autocompleteElement: GooglePlaceAutocompleteElement | undefined;
    let isMounted = true;
    let lastValidValue = initialValueRef.current;
    let selectedPlaceId = initialValueRef.current ? "initial" : undefined;

    if (!apiKey || !autocompleteContainerRef.current) {
      return;
    }

    loadPlacesLibrary(apiKey)
      .then(({ PlaceAutocompleteElement }) => {
        if (!isMounted || !autocompleteContainerRef.current) {
          return;
        }

        autocompleteElement = new PlaceAutocompleteElement();
        const element = autocompleteElement;
        element.id = id;
        element.placeholder = placeholder;
        element.value = initialValueRef.current;
        element.tabIndex = 0;
        element.className = "loci-place-autocomplete block w-full";
        element.style.backgroundColor = "transparent";
        element.style.border = "0";
        element.style.colorScheme = "dark";

        const handleInput: EventListener = (event) => {
          const nextValue = getInputValue(event);
          callbacksRef.current.onChange(nextValue);

          if (nextValue === lastValidValue) {
            callbacksRef.current.onValidChange?.(true);
          } else {
            selectedPlaceId = undefined;
            callbacksRef.current.onValidChange?.(false);
          }

          if (nextValue.trim() && !hasLetterOrNumber.test(nextValue)) {
            setError("Enter a place name with letters or numbers.");
          } else {
            setError(undefined);
          }
        };

        const handleBlur: EventListener = (event) => {
          const nextValue = getInputValue(event);
          callbacksRef.current.onChange(nextValue);

          if (!nextValue.trim()) {
            setError(required ? "Choose a location from the Google Maps suggestions." : undefined);
            return;
          }

          if (!hasLetterOrNumber.test(nextValue)) {
            setError("Enter a place name with letters or numbers.");
            return;
          }

          if (!selectedPlaceId && nextValue !== lastValidValue) {
            setError("Choose a valid location from the Google Maps suggestions.");
            callbacksRef.current.onValidChange?.(false);
          }
        };

        const handleSelect: EventListener = async (event) => {
          const { placePrediction } = event as GooglePlaceSelectEvent;
          const place = placePrediction.toPlace();

          await place.fetchFields({
            fields: placeFields,
          });

          if (!place.id || !place.location) {
            selectedPlaceId = undefined;
            callbacksRef.current.onValidChange?.(false);
            setError("Choose a valid location from the Google Maps suggestions.");
            return;
          }

          const placeLabel = place.formattedAddress ?? place.displayName ?? "";
          element.value = placeLabel;
          selectedPlaceId = place.id;
          lastValidValue = placeLabel;
          callbacksRef.current.onChange(placeLabel);
          callbacksRef.current.onPlaceSelect?.({
            label: placeLabel,
            placeId: place.id,
            location: {
              lat: place.location.lat(),
              lng: place.location.lng(),
            },
          });
          callbacksRef.current.onValidChange?.(true);
          setError(undefined);
        };

        element.addEventListener("input", handleInput);
        element.addEventListener("blur", handleBlur);
        element.addEventListener("gmp-select", handleSelect);
        autocompleteContainerRef.current.replaceChildren(element);

        if (initialValueRef.current) {
          callbacksRef.current.onValidChange?.(true);
        }

        if (autoFocus) {
          requestAnimationFrame(() => {
            element.focus();
          });
        }
      })
      .catch((loadError: Error) => {
        if (isMounted) {
          setError(loadError.message);
        }
      });

    return () => {
      isMounted = false;

      if (autocompleteElement) {
        autocompleteElement.remove();
      }
    };
  }, [apiKey, autoFocus, id, placeholder, required]);

  return (
    <Field data-invalid={Boolean(visibleError)}>
      {label ? <FieldLabel htmlFor={id}>{label}</FieldLabel> : null}
      <div
        ref={autocompleteContainerRef}
        className="min-h-10 w-full border"
      />
      {visibleError ? <FieldError>{visibleError}</FieldError> : null}
    </Field>
  );
}
