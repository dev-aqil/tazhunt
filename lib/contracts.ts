/** Shared request/response shapes for student, organizer, and API code. */
export type EventStatus =
  | "draft"
  | "published"
  | "confirmed"
  | "changed"
  | "cancelled"
  | "completed";

export type TransportMode = "walk" | "drive" | "bicycle" | "motorcycle" | "transit";
export type SearchRadiusKm = 1 | 3 | 5 | 10;

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Venue extends Coordinates {
  id: string;
  name: string;
  address: string;
  photoUrl: string | null;
}

export interface Organization {
  id: string;
  name: string;
  verified: boolean;
}

/** Read model shared by discovery, details, saved events, and organizer views. */
export interface TazkirahEvent {
  id: string;
  title: string;
  speaker: string | null;
  topic: string | null;
  description: string | null;
  startsAt: string;
  endsAt: string | null;
  venue: Venue;
  organization: Organization;
  posterUrl: string | null;
  status: EventStatus;
  lastConfirmedAt: string | null;
  updatedAt: string;
}

export interface EventListItem extends TazkirahEvent {
  /** Straight-line distance from the selected anchor, when supplied. */
  distanceKm: number | null;
}

export interface EventInput {
  title: string;
  speaker: string | null;
  topic: string | null;
  description: string | null;
  startsAt: string;
  endsAt: string | null;
  venueId: string;
  posterUrl: string | null;
}

export type EventAction = "publish" | "confirm" | "cancel";

export interface PosterSuggestion {
  title: string | null;
  speaker: string | null;
  date: string | null;
  time: string | null;
  venueName: string | null;
  description: string | null;
}

export interface TravelRequest {
  origin: Coordinates;
  destination: Coordinates;
}

export interface TravelOption {
  mode: TransportMode;
  available: boolean;
  durationSeconds: number | null;
  distanceMeters: number | null;
  directionsUrl: string | null;
}

export type ApiResponse<T> =
  | { data: T; error: null }
  | { data: null; error: { code: string; message: string } };
