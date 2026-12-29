"use client";

import type { MemoryLocation } from "./memory";

type MapOptions = {
  center: { lat: number; lng: number };
  zoom: number;
  mapId: string;
  disableDefaultUI?: boolean;
  zoomControl?: boolean;
  mapTypeControl?: boolean;
  streetViewControl?: boolean;
  fullscreenControl?: boolean;
};

type LatLngLiteral = {
  lat: number;
  lng: number;
};

type LatLng = {
  lat: () => number;
  lng: () => number;
};

type GooglePlace = {
  formattedAddress?: string;
  location?: LatLng;
  fetchFields: (options: { fields: string[] }) => Promise<void>;
};

export type GooglePlacePrediction = {
  placeId: string;
  text: { toString: () => string };
  toPlace: () => GooglePlace;
};

export type GoogleAutocompleteSessionToken = InstanceType<
  GooglePlacesLibrary["AutocompleteSessionToken"]
>;

export type GoogleMapInstance = {
  addListener: (
    event: "tilesloaded",
    listener: () => void,
  ) => { remove: () => void };
  fitBounds: (bounds: unknown, padding?: number) => void;
  setCenter: (center: LatLngLiteral) => void;
  setZoom: (zoom: number) => void;
};

type GoogleMarkerLibrary = {
  AdvancedMarkerElement: new (options: {
    map: GoogleMapInstance;
    position: LatLngLiteral;
    title: string;
    gmpClickable: boolean;
  }) => HTMLElement & { map: GoogleMapInstance | null };
};

type GooglePlacesLibrary = {
  Place: new (options: { id: string }) => GooglePlace;
  AutocompleteSessionToken: new () => object;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions: (request: {
      input: string;
      sessionToken: GoogleAutocompleteSessionToken;
    }) => Promise<{
      suggestions: { placePrediction: GooglePlacePrediction | null }[];
    }>;
  };
};

type GoogleMapsApi = {
  maps: {
    importLibrary?: (libraryName: "places") => Promise<GooglePlacesLibrary>;
    Map: new (element: HTMLElement, options: MapOptions) => GoogleMapInstance;
    LatLngBounds: new () => {
      extend: (point: LatLngLiteral) => void;
    };
    marker?: GoogleMarkerLibrary;
    places?: Partial<GooglePlacesLibrary>;
  };
};

declare global {
  interface Window {
    google?: GoogleMapsApi;
    googleMapsScriptLoading?: Promise<void>;
    initLociGoogleMap?: () => void;
    gm_authFailure?: () => void;
  }
}

export function loadGoogleMaps(apiKey: string) {
  // Google exposes maps before the callback signals that Places and markers are ready.
  if (window.googleMapsScriptLoading) {
    return window.googleMapsScriptLoading;
  }

  if (window.google?.maps) {
    return Promise.resolve();
  }

  window.googleMapsScriptLoading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const callbackName = "initLociGoogleMap";

    window[callbackName] = () => resolve();
    window.gm_authFailure = () => {
      reject(
        new Error(
          "Google Maps rejected the API key. Check that Maps JavaScript API and Places API are enabled and localhost is allowed in the key restrictions.",
        ),
      );
    };

    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&libraries=places,marker&loading=async&callback=${callbackName}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      window.googleMapsScriptLoading = undefined;
      reject(
        new Error(
          "Google Maps could not be loaded. Check browser privacy blockers, network access, and key referrer restrictions.",
        ),
      );
    };

    document.head.appendChild(script);
  });

  return window.googleMapsScriptLoading;
}

export async function loadPlacesLibrary(apiKey: string) {
  await loadGoogleMaps(apiKey);

  if (window.google?.maps.importLibrary) {
    return window.google.maps.importLibrary("places");
  }

  const { Place, AutocompleteSuggestion, AutocompleteSessionToken } =
    window.google?.maps.places ?? {};
  if (Place && AutocompleteSuggestion && AutocompleteSessionToken) {
    return { Place, AutocompleteSuggestion, AutocompleteSessionToken };
  }

  throw new Error(
    "Google Places could not be loaded. Make sure Places API (New) is enabled.",
  );
}

async function savedPlace(apiKey: string, placeId: string) {
  if (!apiKey) throw new Error("Google Maps API key is missing.");
  const { Place } = await loadPlacesLibrary(apiKey);
  return new Place({ id: placeId });
}

export async function resolveCoordinates(apiKey: string, placeId: string) {
  const place = await savedPlace(apiKey, placeId);
  await place.fetchFields({ fields: ["location"] });
  return coordinates(place);
}

export async function resolveAddress(apiKey: string, placeId: string) {
  const place = await savedPlace(apiKey, placeId);
  await place.fetchFields({ fields: ["formattedAddress"] });
  return place.formattedAddress || null;
}

function coordinates(place: GooglePlace) {
  if (!place.location) throw new Error("Place has no coordinates.");
  return { lat: place.location.lat(), lng: place.location.lng() };
}

export async function readPlace(
  place: GooglePlace,
  placeId: string,
  fallback?: string,
): Promise<MemoryLocation> {
  await place.fetchFields({ fields: ["formattedAddress", "location"] });
  const { lat, lng } = coordinates(place);
  return {
    placeId,
    lat,
    lng,
    label:
      place.formattedAddress ||
      fallback ||
      `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
  };
}
