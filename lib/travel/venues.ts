import type { Coordinates, Venue, TazkirahEvent } from "../contracts";

export const anchors = {
  sunway: { name: "Sunway University", latitude: 3.0681, longitude: 101.6041 },
  bangi: { name: "Seksyen 3, Bandar Baru Bangi", latitude: 2.9426, longitude: 101.7787 },
} satisfies Record<string, Coordinates & { name: string }>;

// Curated venue locations, distinct from confirmed event schedules.
export const venues: Venue[] = [
  { id: "sunway-husna", name: "Masjid Al-Husna", address: "Jalan PJS 10/22, Bandar Sunway", latitude: 3.0748909, longitude: 101.6070986, photoUrl: null },
  { id: "sunway-amin", name: "Masjid Al-Amin", address: "Jalan PJS 10/11A, Bandar Sunway", latitude: 3.0760982, longitude: 101.6031581, photoUrl: null },
  { id: "sunway-bukhari", name: "Surau Al-Bukhari", address: "Jalan PJS 7/13, Bandar Sunway", latitude: 3.064847, longitude: 101.6153539, photoUrl: null },
  { id: "ss15-darul-ehsan", name: "Masjid Darul Ehsan", address: "Jalan SS 15/2E, Subang Jaya", latitude: 3.0804, longitude: 101.58553, photoUrl: null },
  { id: "bangi-raudhah", name: "Surau Ar-Raudhah", address: "Jalan 3/1, Seksyen 3, Bandar Baru Bangi", latitude: 2.9369618, longitude: 101.7774154, photoUrl: null },
  { id: "bangi-sobah", name: "Surau As-Sobah", address: "Jalan 3/4, Seksyen 3, Bandar Baru Bangi", latitude: 2.9474832, longitude: 101.7787765, photoUrl: null },
  { id: "bangi-perdana", name: "Surau Bangi Perdana", address: "Jalan 3/13, Seksyen 3 Tambahan, Bandar Baru Bangi", latitude: 2.94714, longitude: 101.78116, photoUrl: null },
];

// Example schedules for the Bangi preset only. These are not verified programmes.
export function getSampleEvents(): TazkirahEvent[] {
  const titles = ["Kuliah Maghrib", "Tazkirah Remaja", "Pengajian Al-Quran"];
  const selected = venues.filter(venue => venue.id.startsWith("bangi-"));
  return selected.map((venue, index) => {
    const today = new Date();
    const date = new Date(today.getTime() + (index + 1) * 86400000);
    const day = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit",
    }).format(date);
    return {
      id: "sample-" + venue.id,
      title: titles[index],
      speaker: null,
      topic: null,
      description: null,
      startsAt: new Date(day + "T19:30:00+08:00").toISOString(),
      endsAt: null,
      venue,
      organization: { id: "sample-" + venue.id, name: venue.name, verified: false },
      posterUrl: null,
      status: "published",
      lastConfirmedAt: null,
      updatedAt: today.toISOString(),
    };
  });
}
