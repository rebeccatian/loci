window.coordinateRequests = 0;

class Place {
  constructor({ id }) {
    this.formattedAddress = id;
    this.location = { lat: () => 41.88, lng: () => -87.62 };
  }
  async fetchFields({ fields }) {
    if (fields.includes("location")) window.coordinateRequests++;
  }
}

class Marker extends EventTarget {
  constructor({ map, title }) {
    super();
    this.button = document.createElement("button");
    this.button.textContent = title;
    this.button.onclick = () => this.dispatchEvent(new Event("gmp-click"));
    map.container.append(this.button);
  }
  set map(value) {
    if (!value) this.button.remove();
  }
}

window.google = {
  maps: {
    Map: class {
      constructor(container) {
        this.container = container;
      }
      addListener(event, callback) {
        const id = requestAnimationFrame(callback);
        return { remove: () => cancelAnimationFrame(id) };
      }
      setCenter() {}
      setZoom() {}
      fitBounds() {}
    },
    LatLngBounds: class {
      extend() {}
    },
    marker: { AdvancedMarkerElement: Marker },
    places: {
      Place,
      AutocompleteSessionToken: class {},
      AutocompleteSuggestion: {
        async fetchAutocompleteSuggestions({ input }) {
          const placePrediction = {
            placeId: input,
            text: input,
            toPlace: () => new Place({ id: input }),
          };
          return { suggestions: [{ placePrediction }] };
        },
      },
    },
  },
};
window.initLociGoogleMap();
