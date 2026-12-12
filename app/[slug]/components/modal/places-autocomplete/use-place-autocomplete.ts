import { useEffect, useRef, useState } from "react";

import {
  type GoogleAutocompleteSessionToken,
  type GooglePlacePrediction,
  loadPlacesLibrary,
} from "@/lib/google-maps";

export type PlaceAutocompleteOptions = {
  apiKey: string;
  onChange: (value: string) => void;
  onPlaceSelect: (place: {
    label: string;
    placeId: string;
    location: { lat: number; lng: number };
  }) => void;
  onValidChange: (isValid: boolean) => void;
  initialValue: string;
  initiallyValid: boolean;
  required?: boolean;
};

type RequestState =
  | { status: "idle" }
  | { status: "suggestions"; predictions: GooglePlacePrediction[] }
  | { status: "search-error" }
  | { status: "resolving-place" }
  | { status: "place-error" };

const idle = { status: "idle" } as const;
const hasLetterOrNumber = /[\p{L}\p{N}]/u;
const emptyPredictions: GooglePlacePrediction[] = [];

export function predictionLabel(prediction: GooglePlacePrediction) {
  return prediction.text.toString();
}

export function usePlaceAutocomplete({
  apiKey,
  initialValue,
  initiallyValid,
  required,
  suggestionsRequested,
  onChange,
  onPlaceSelect,
  onValidChange,
}: PlaceAutocompleteOptions & { suggestionsRequested: boolean }) {
  const [input, setInput] = useState(initialValue);
  const [acceptedValue, setAcceptedValue] = useState(initiallyValid ? initialValue : null);
  const [showValidation, setShowValidation] = useState(false);
  const [request, setRequest] = useState<RequestState>(idle);
  const token = useRef<GoogleAutocompleteSessionToken | null>(null);
  const selectionVersion = useRef(0);

  const query = input.trim();
  const hasSearchText = hasLetterOrNumber.test(query);
  const isValid = input === acceptedValue;
  const resolving = request.status === "resolving-place";
  const showSuggestions = Boolean(apiKey && suggestionsRequested && !resolving && !isValid && hasSearchText);
  const predictions = showSuggestions && request.status === "suggestions" ? request.predictions : emptyPredictions;

  let suggestionMessage = "";
  if (showSuggestions) {
    if (request.status === "search-error") {
      suggestionMessage = "Couldn’t load suggestions. Edit your search to try again.";
    } else if (request.status !== "suggestions") {
      suggestionMessage = "Searching for places…";
    } else if (!predictions.length) {
      suggestionMessage = "No matching places.";
    }
  }

  let error = "";
  if (!apiKey) {
    error = "Google Maps API key is missing.";
  } else if (request.status === "place-error") {
    error = "Couldn’t load that place. Choose a suggestion to try again.";
  } else if (!isValid && query && !hasSearchText) {
    error = "Enter a place name with letters or numbers.";
  } else if (showValidation && !isValid && !resolving && (query || required)) {
    error = "Choose a location from the suggestions.";
  }

  useEffect(() => () => {
    selectionVersion.current += 1;
  }, []);

  useEffect(() => {
    if (!showSuggestions) return;

    let canceled = false;
    const timer = window.setTimeout(async () => {
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = await loadPlacesLibrary(apiKey);
        if (canceled) return;

        token.current ??= new AutocompleteSessionToken();
        const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: input.trim(),
          sessionToken: token.current,
        });

        if (!canceled) {
          const predictions = suggestions.flatMap(({ placePrediction }) => placePrediction ? [placePrediction] : []);
          setRequest({ status: "suggestions", predictions });
        }
      } catch {
        if (!canceled) setRequest({ status: "search-error" });
      }
    }, 250);

    return () => {
      canceled = true;
      window.clearTimeout(timer);
    };
  }, [apiKey, input, showSuggestions]);

  function changeInput(value: string) {
    if (value === input) return;

    selectionVersion.current += 1;
    if (!value.trim()) token.current = null;
    setRequest(idle);
    setShowValidation(false);
    setInput(value);
    onChange(value);
    onValidChange(value === acceptedValue);
  }

  function clearSuggestions() {
    setRequest((current) => current.status === "suggestions" || current.status === "search-error" ? idle : current);
  }

  async function selectPlace(prediction: GooglePlacePrediction) {
    const version = ++selectionVersion.current;
    token.current = null;
    setRequest({ status: "resolving-place" });
    setShowValidation(false);
    onValidChange(false);

    try {
      const place = prediction.toPlace();
      await place.fetchFields({ fields: ["formattedAddress", "location"] });
      if (version !== selectionVersion.current) return;
      if (!place.location) throw new Error("Place has no coordinates");

      const label = place.formattedAddress || predictionLabel(prediction);
      const location = { lat: place.location.lat(), lng: place.location.lng() };
      setInput(label);
      setAcceptedValue(label);
      setRequest(idle);
      onChange(label);
      onPlaceSelect({ label, placeId: prediction.placeId, location });
      onValidChange(true);
    } catch {
      if (version === selectionVersion.current) setRequest({ status: "place-error" });
    }
  }

  return {
    input,
    error,
    resolving,
    showSuggestions,
    predictions,
    suggestionMessage,
    changeInput,
    clearSuggestions,
    selectPlace,
    validateInput: () => setShowValidation(true),
  };
}
