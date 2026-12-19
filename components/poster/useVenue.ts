import { useEffect, useState } from "react";
import type { Venue } from "../../lib/contracts";
import { requestMapPlaces } from "../../lib/poster/client";
import { matchVenue, splitLocation, type ChosenVenue, type MapPlace } from "../../lib/poster/venue";

interface Search {
  text: string;
  /** null when the map search failed. */
  places: MapPlace[] | null;
}

export interface VenueState {
  savedVenue: Venue | null;
  /** undefined until the typed location has been looked up, null when the map search failed. */
  places: MapPlace[] | null | undefined;
  pickedPlace: MapPlace | null;
  /** What to save, or null while the organizer still has to confirm the place. */
  chosen: ChosenVenue | null;
  isSearching: boolean;
  /** True when the text has changed since the last search. */
  canSearch: boolean;
  search: () => void;
  pick: (place: MapPlace) => void;
}

/** Links the typed location to a saved venue, or finds it on the map for the organizer to confirm. */
export function useVenue(text: string, venues: Venue[]): VenueState {
  const location = text.trim();
  // Search the poster's location straight away. After that, search only when asked, not on every key press.
  const [searchText, setSearchText] = useState(location);
  const [attempt, setAttempt] = useState(0);
  const [found, setFound] = useState<Search | null>(null);
  const [picked, setPicked] = useState<{ text: string; place: MapPlace } | null>(null);

  const savedVenue = matchVenue(splitLocation(location), venues);
  const isWaiting = Boolean(location) && !savedVenue && searchText === location;

  useEffect(() => {
    if (!isWaiting) return;
    const controller = new AbortController();
    requestMapPlaces(searchText, controller.signal).then((places) => {
      if (!controller.signal.aborted) setFound({ text: searchText, places });
    });
    return () => controller.abort();
  }, [isWaiting, searchText, attempt]);

  // Results and choices for an earlier text must never apply to the current one.
  const places = !savedVenue && found?.text === location ? found.places : undefined;
  const pickedPlace = !savedVenue && picked?.text === location ? picked.place : null;
  const { venueName } = splitLocation(location);
  const newVenue = pickedPlace && venueName
    ? { name: venueName, address: pickedPlace.address, latitude: pickedPlace.latitude, longitude: pickedPlace.longitude }
    : null;

  return {
    savedVenue,
    places,
    pickedPlace,
    chosen: savedVenue ? { venueId: savedVenue.id, newVenue: null } : newVenue && { venueId: null, newVenue },
    isSearching: isWaiting && places === undefined,
    canSearch: location.length >= 3 && !savedVenue && (searchText !== location || places === null),
    search: () => {
      setFound(null);
      setSearchText(location);
      setAttempt((count) => count + 1);
    },
    pick: (place) => setPicked({ text: location, place }),
  };
}
