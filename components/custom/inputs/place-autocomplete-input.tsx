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
  const onChangeRef = useRef(onChange);
  const onPlaceSelectRef = useRef(onPlaceSelect);
  const onValidChangeRef = useRef(onValidChange);
  const initialValueRef = useRef(initialValue);
  const lastValidValueRef = useRef(initialValue);
  const selectedPlaceIdRef = useRef<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>();
  const visibleError = apiKey ? error : "Google Maps API key is missing.";

  useEffect(() => {
    onChangeRef.current = onChange;
    onPlaceSelectRef.current = onPlaceSelect;
    onValidChangeRef.current = onValidChange;
  }, [onChange, onPlaceSelect, onValidChange]);

  useEffect(() => {
    let autocompleteElement: GooglePlaceAutocompleteElement | undefined;
    let isMounted = true;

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
          const nextValue = (event.target as GooglePlaceAutocompleteElement).value ?? "";
          onChangeRef.current(nextValue);

          if (nextValue === lastValidValueRef.current) {
            onValidChangeRef.current?.(true);
          } else {
            selectedPlaceIdRef.current = undefined;
            onValidChangeRef.current?.(false);
          }

          if (nextValue.trim() && !hasLetterOrNumber.test(nextValue)) {
            setError("Enter a place name with letters or numbers.");
          } else {
            setError(undefined);
          }
        };

        const handleBlur: EventListener = (event) => {
          const nextValue = (event.target as GooglePlaceAutocompleteElement).value ?? "";
          onChangeRef.current(nextValue);

          if (!nextValue.trim()) {
            setError(required ? "Choose a location from the Google Maps suggestions." : undefined);
            return;
          }

          if (!hasLetterOrNumber.test(nextValue)) {
            setError("Enter a place name with letters or numbers.");
            return;
          }

          if (!selectedPlaceIdRef.current && nextValue !== lastValidValueRef.current) {
            setError("Choose a valid location from the Google Maps suggestions.");
            onValidChangeRef.current?.(false);
          }
        };

        const handleSelect: EventListener = async (event) => {
          const { placePrediction } = event as GooglePlaceSelectEvent;
          const place = placePrediction.toPlace();

          await place.fetchFields({
            fields: ["id", "displayName", "formattedAddress", "location"],
          });

          if (!place.id || !place.location) {
            selectedPlaceIdRef.current = undefined;
            onValidChangeRef.current?.(false);
            setError("Choose a valid location from the Google Maps suggestions.");
            return;
          }

          const placeLabel = place.formattedAddress ?? place.displayName ?? "";
          element.value = placeLabel;
          selectedPlaceIdRef.current = place.id;
          lastValidValueRef.current = placeLabel;
          onChangeRef.current(placeLabel);
          onPlaceSelectRef.current?.({
            label: placeLabel,
            placeId: place.id,
            location: {
              lat: place.location.lat(),
              lng: place.location.lng(),
            },
          });
          onValidChangeRef.current?.(true);
          setError(undefined);
        };

        element.addEventListener("input", handleInput);
        element.addEventListener("blur", handleBlur);
        element.addEventListener("gmp-select", handleSelect);
        autocompleteContainerRef.current.replaceChildren(element);

        if (initialValueRef.current) {
          onValidChangeRef.current?.(true);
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
