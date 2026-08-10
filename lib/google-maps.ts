"use client";

type MapOptions = {
  center: { lat: number; lng: number };
  zoom: number;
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

export type GooglePlace = {
  displayName?: string;
  formattedAddress?: string;
  id?: string;
  location?: LatLng;
  fetchFields: (options: { fields: string[] }) => Promise<void>;
};

export type GooglePlacePrediction = {
  toPlace: () => GooglePlace;
};

export type GooglePlaceSelectEvent = Event & {
  placePrediction: GooglePlacePrediction;
};

export type GoogleMapInstance = {
  fitBounds: (bounds: unknown, padding?: number) => void;
  setCenter: (center: LatLngLiteral) => void;
  setZoom: (zoom: number) => void;
};

export type GoogleMapsEventListener = {
  remove: () => void;
};

export type GoogleMarkerInstance = {
  addListener: (eventName: "click", handler: () => void) => GoogleMapsEventListener;
  setMap: (map: GoogleMapInstance | null) => void;
  setPosition: (position: LatLngLiteral) => void;
  setTitle: (title: string) => void;
};

export type GooglePlaceAutocompleteElement = HTMLElement & {
  placeholder: string;
  includedPrimaryTypes?: string[];
  value?: string;
  addEventListener: (
    eventName: "gmp-select" | "input" | "blur",
    handler: EventListener
  ) => void;
  removeEventListener: (
    eventName: "gmp-select" | "input" | "blur",
    handler: EventListener
  ) => void;
};

type GooglePlacesLibrary = {
  PlaceAutocompleteElement: new (options?: {
    includedPrimaryTypes?: string[];
  }) => GooglePlaceAutocompleteElement;
};

export type GoogleMapsApi = {
  maps: {
    importLibrary?: (libraryName: "places") => Promise<GooglePlacesLibrary>;
    Map: new (element: HTMLElement, options: MapOptions) => GoogleMapInstance;
    LatLngBounds: new () => {
      extend: (point: LatLngLiteral) => void;
    };
    Marker: new (options: {
      map: GoogleMapInstance;
      position: LatLngLiteral;
      title?: string;
    }) => GoogleMarkerInstance;
    event: {
      clearInstanceListeners: (instance: unknown) => void;
    };
    places?: {
      PlaceAutocompleteElement?: GooglePlacesLibrary["PlaceAutocompleteElement"];
    };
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
  if (window.google?.maps) {
    return Promise.resolve();
  }

  if (window.googleMapsScriptLoading) {
    return window.googleMapsScriptLoading;
  }

  window.googleMapsScriptLoading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const callbackName = "initLociGoogleMap";

    window[callbackName] = () => resolve();
    window.gm_authFailure = () => {
      reject(
        new Error(
          "Google Maps rejected the API key. Check that Maps JavaScript API and Places API are enabled and localhost is allowed in the key restrictions."
        )
      );
    };

    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&libraries=places&loading=async&callback=${callbackName}`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      window.googleMapsScriptLoading = undefined;
      reject(
        new Error(
          "Google Maps could not be loaded. Check browser privacy blockers, network access, and key referrer restrictions."
        )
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

  if (window.google?.maps.places?.PlaceAutocompleteElement) {
    return {
      PlaceAutocompleteElement: window.google.maps.places.PlaceAutocompleteElement,
    };
  }

  throw new Error("Google Places could not be loaded. Make sure Places API (New) is enabled.");
}
