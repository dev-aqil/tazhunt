import type { VenueState } from "./useVenue";
import styles from "./poster.module.css";

interface VenuePlacesProps {
  venue: VenueState;
}

const mapUrl = (latitude: number, longitude: number) =>
  `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=18/${latitude}/${longitude}`;

/** Shown under the venue box: the saved venue, or places on the map for the organizer to confirm. */
export function VenuePlaces({ venue }: VenuePlacesProps) {
  const { savedVenue, places, pickedPlace, isSearching, canSearch, search, pick } = venue;
  if (savedVenue) return <p className={styles.saved}><b>Saved venue:</b> {savedVenue.name}, {savedVenue.address}. Not this place? Add its area above.</p>;

  return (
    <div className={styles.places} aria-live="polite">
      {canSearch && <button type="button" className={styles.secondary} onClick={search}>Find on the map</button>}
      {isSearching && <p>Finding this place on the map…</p>}
      {places === null && <p>We couldn't reach the map. Try again.</p>}
      {places?.length === 0 && <p>We couldn't find this on the map. Add or correct the street or area above, then search again.</p>}
      {places && places.length > 0 && (
        <fieldset>
          <legend>Is this the right place?</legend>
          {places.map((place) => (
            <div key={`${place.latitude},${place.longitude}`} className={styles.place}>
              <label>
                <input type="radio" name="place" checked={pickedPlace === place} onChange={() => pick(place)} />
                <span><b>{place.name}</b><br />{place.address}</span>
              </label>
              <a href={mapUrl(place.latitude, place.longitude)} target="_blank" rel="noopener noreferrer" aria-label={`See ${place.name} on the map`}>See map</a>
            </div>
          ))}
          <p className={styles.credit}>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a></p>
        </fieldset>
      )}
    </div>
  );
}
