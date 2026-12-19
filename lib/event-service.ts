import type { SupabaseClient } from "@supabase/supabase-js";
import type { EventStatus, Organization, TazkirahEvent, Venue } from "./contracts";

export const EVENT_SELECT = `
  id,
  title,
  speaker,
  topic,
  description,
  starts_at,
  ends_at,
  poster_url,
  status,
  last_confirmed_at,
  updated_at,
  organization_id,
  venue:venues!inner (
    id,
    name,
    address,
    latitude,
    longitude,
    photo_url
  ),
  organization:organizations!inner (
    id,
    name,
    verified
  )
`;

export interface EventRow {
  id: string;
  title: string;
  speaker: string | null;
  topic: string | null;
  description: string | null;
  starts_at: string;
  ends_at: string | null;
  poster_url: string | null;
  status: EventStatus;
  last_confirmed_at: string | null;
  updated_at: string;
  organization_id: string;
  venue: {
    id: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    photo_url: string | null;
  } | Array<{
    id: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    photo_url: string | null;
  }>;
  organization: {
    id: string;
    name: string;
    verified: boolean;
  } | Array<{
    id: string;
    name: string;
    verified: boolean;
  }>;
}

export interface VenueRow {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  photo_url: string | null;
}

export function mapVenue(row: VenueRow): Venue {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    photoUrl: row.photo_url,
  };
}

/** Map a Supabase event row to the public TazkirahEvent contract (never exposes confirmed_by). */
export function mapEvent(row: EventRow): TazkirahEvent {
  const venueRow = Array.isArray(row.venue) ? row.venue[0] : row.venue;
  const orgRow = Array.isArray(row.organization) ? row.organization[0] : row.organization;

  const venue: Venue = mapVenue(venueRow);
  const organization: Organization = {
    id: orgRow.id,
    name: orgRow.name,
    verified: orgRow.verified,
  };

  return {
    id: row.id,
    title: row.title,
    speaker: row.speaker,
    topic: row.topic,
    description: row.description,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    venue,
    organization,
    posterUrl: row.poster_url,
    status: row.status,
    lastConfirmedAt: row.last_confirmed_at,
    updatedAt: row.updated_at,
  };
}

export async function getOrganizerOrgIds(
  supabase: SupabaseClient,
  userId: string
): Promise<string[]> {
  const { data, error } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", userId);
  if (error) throw error;
  return (data ?? []).map((row) => row.organization_id as string);
}
