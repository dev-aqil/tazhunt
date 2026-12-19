import type { Venue } from "../contracts";

export interface PosterLocation {
  venueName: string | null;
  venueAddress: string | null;
}

export interface VenueMatch {
  /** Empty when the organizer must choose. */
  venueId: string;
  /** A saved venue with the same name whose address does not fit the poster's location. */
  similarVenue: Venue | null;
}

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
  return keyWords(savedAddress).size > 0 && posterPlace.length > 0 && !posterPlace.some((word) => savedPlace.has(word));
}

/** Finds the one saved venue that fits both the name and the location on the poster. */
export function matchVenue(location: PosterLocation, venues: Venue[]): VenueMatch {
  const nameWords = toWords(location.venueName);
  const allWords = [...nameWords, ...toWords(location.venueAddress)];
  const sameName = venues.filter((venue) => allWords.length > 0 && hasSameName(allWords, nameWords, venue));
  const matches = sameName.filter((venue) => !isElsewhere(location, venue));
  if (matches.length === 1) return { venueId: matches[0].id, similarVenue: null };
  return { venueId: "", similarVenue: matches.length === 0 && sameName.length === 1 ? sameName[0] : null };
}

/** The location exactly as the poster gives it, for the organizer to compare. */
export function describeLocation({ venueName, venueAddress }: PosterLocation): string {
  return [venueName, venueAddress].filter(Boolean).join(", ");
}
