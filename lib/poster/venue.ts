import type { Coordinates, Venue } from "../contracts";

export interface PosterLocation {
  venueName: string | null;
  venueAddress: string | null;
}

/** A place found on the map. */
export interface MapPlace extends Coordinates {
  name: string;
  address: string;
}

/** A venue that is not saved yet. `name` is what the organizer typed, the rest comes from the map. */
export type NewVenue = MapPlace;

export type ChosenVenue = { venueId: string; newVenue: null } | { venueId: null; newVenue: NewVenue };

const SPELLINGS: Record<string, string> = { msjd: "masjid", mosque: "masjid", musolla: "surau", musalla: "surau", jln: "jalan", tmn: "taman", kg: "kampung" };
const VENUE_TYPES = new Set(["masjid", "surau"]);
/** Words that do not tell one place from another, including the Arabic "the" in names such as As-Salam. */
const COMMON_WORDS = new Set([
  "demo", "al", "ad", "an", "ar", "as", "ash", "asy", "at", "az", "di", "dan", "the", "of", "at", "and",
  "dewan", "solat", "utama", "ruang", "bilik", "kuliah", "hall", "aras", "tingkat", "level", "blok", "block",
  "jalan", "lorong", "persiaran", "taman", "kampung", "seksyen", "bandar", "no", "lot", "jamek", "jamik",
  "malaysia", "universiti", "university", "kampus", "campus", "uia", "uiam", "iium",
]);

const toWords = (text: string | null) =>
  (text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’‘`]/g, "").replace(/\bkl\b/g, "kuala lumpur")
    .split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((word) => SPELLINGS[word] ?? word);

const keyWords = (words: string[]) => new Set(words.filter((word) => !COMMON_WORDS.has(word) && !VENUE_TYPES.has(word) && !/^\d{1,4}$/.test(word)));
const isWithin = (part: Set<string>, whole: Set<string>) => part.size > 0 && [...part].every((word) => whole.has(word));
/** "As-Salam", "As Salam" and "Assalam" are the same name. */
const joined = (words: string[]) => words.filter((word) => word !== "demo").join("");

function hasSameName(posterWords: string[], posterNameWords: string[], venue: Venue): boolean {
  const acronym = /\(([A-Z]{3,})\)/.exec(venue.name)?.[1];
  const venueWords = toWords(venue.name.replace(/\([^)]*\)/g, " "));
  const posterType = posterNameWords.find((word) => VENUE_TYPES.has(word));
  const venueType = venueWords.find((word) => VENUE_TYPES.has(word));
  if (posterType && venueType && posterType !== venueType) return false;

  if (joined(venueWords) === joined(posterNameWords)) return true;
  return isWithin(keyWords(venueWords), keyWords(posterWords))
    || (posterType === venueType && isWithin(keyWords(posterNameWords), keyWords(venueWords)))
    || (acronym !== undefined && posterWords.includes(acronym.toLowerCase()));
}

/** True when the poster gives a location and none of it fits the saved venue. */
function isElsewhere({ venueName, venueAddress }: PosterLocation, venue: Venue): boolean {
  const posterName = new Set(toWords(venueName));
  const savedName = toWords(venue.name);
  const addressPlace = [...keyWords(toWords(venueAddress))].filter((word) => !posterName.has(word));
  const namePlace = [...keyWords([...posterName])].filter((word) => !joined(savedName).includes(word));
  const posterPlace = [...addressPlace, ...namePlace];

  const savedAddress = toWords(venue.address);
  const savedPlace = keyWords([...savedName, ...savedAddress]);
  // A shared state or city alone does not establish that two same-named mosques are the same place.
  const broadAreas = new Set(["selangor", "kuala", "lumpur", "johor", "kedah", "kelantan", "melaka", "negeri", "sembilan", "pahang", "perak", "perlis", "pulau", "pinang", "sabah", "sarawak", "terengganu", "putrajaya", "labuan"]);
  return keyWords(savedAddress).size > 0 && posterPlace.length > 0 &&
    !posterPlace.some((word) => !broadAreas.has(word) && savedPlace.has(word));
}

/** Finds the one saved venue that fits both the name and the location, or null when none or several fit. */
export function matchVenue(location: PosterLocation, venues: Venue[]): Venue | null {
  const nameWords = toWords(location.venueName);
  const allWords = [...nameWords, ...toWords(location.venueAddress)];
  const matches = venues.filter((venue) => allWords.length > 0 && hasSameName(allWords, nameWords, venue) && !isElsewhere(location, venue));
  return matches.length === 1 ? matches[0] : null;
}

/** The location from the poster as one line of text for the organizer to edit. */
export function describeLocation({ venueName, venueAddress }: PosterLocation): string {
  return [venueName, venueAddress].filter(Boolean).join(", ");
}

const splitParts = (text: string) => text.split(",").map((part) => part.trim()).filter(Boolean);

/** Reads typed text as a venue name, then everything after the first comma as its address. */
export function splitLocation(text: string): PosterLocation {
  const [venueName, ...address] = splitParts(text);
  return { venueName: venueName ?? null, venueAddress: address.join(", ") || null };
}

/** Map searches to try in order. Halls and floors confuse the map, so the second keeps only the name and the last area. */
export function mapQueries(text: string): string[] {
  const parts = splitParts(text);
  return [...new Set([parts.join(", "), ...(parts.length > 2 ? [`${parts[0]}, ${parts[parts.length - 1]}`] : [])])];
}

/** Checks an OpenStreetMap search response and keeps only complete places. */
export function toMapPlaces(body: unknown): MapPlace[] {
  if (!Array.isArray(body)) throw new Error("The map search returned an unexpected response.");
  return body.flatMap((item): MapPlace[] => {
    const { display_name: label, lat, lon } = (item ?? {}) as Record<string, unknown>;
    const latitude = parseFloat(String(lat));
    const longitude = parseFloat(String(lon));
    const [name, ...address] = typeof label === "string" ? splitParts(label) : [];
    if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return [];
    return [{ name, address: address.filter((part) => part !== "Malaysia").join(", "), latitude, longitude }];
  });
}
