"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Coordinates, TazkirahEvent, Venue } from "@/lib/contracts";
import { anchors, getSampleEvents, venues as curatedVenues } from "@/lib/travel/venues";
import { haversineKm } from "@/lib/validation";
import { directionsUrl, type RouteMode, type TravelMatrixItem } from "@/lib/travel/valhalla";
import VenueMap from "./venue-map";

const radii = [1, 5, 15] as const;
const modeLabels = { walk: "Walk", motorcycle: "Motorcycle", drive: "Car" } as const;
type AnchorChoice = "sunway" | "bangi" | "current";

function displayEta(item: TravelMatrixItem | undefined) {
  return item?.available && item.durationSeconds !== null ? Math.max(1, Math.round(item.durationSeconds / 60)) + " min" : null;
}

function formatEventDate(event: TazkirahEvent) {
  return new Intl.DateTimeFormat("en-MY", {
    timeZone: "Asia/Kuala_Lumpur", weekday: "short", day: "numeric", month: "short",
    hour: "numeric", minute: "2-digit",
  }).format(new Date(event.startsAt));
}

export default function NearbyTravel() {
  const [choice, setChoice] = useState<AnchorChoice>("sunway");
  const [gps, setGps] = useState<Coordinates | null>(null);
  const [notice, setNotice] = useState("");
  const [radius, setRadius] = useState<(typeof radii)[number]>(5);
  const [mode, setMode] = useState<RouteMode>("motorcycle");
  const [focused, setFocused] = useState(true);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [eventData, setEventData] = useState<TazkirahEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [matrix, setMatrix] = useState<Record<string, TravelMatrixItem[]>>({});
  const [routeError, setRouteError] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);

  const origin = choice === "current" && gps ? gps : choice === "bangi" ? anchors.bangi : anchors.sunway;
  const originKey = origin.latitude + "," + origin.longitude;

  function chooseLocation(value: AnchorChoice) {
    setNotice("");
    setSelectedId(null);
    if (value !== "current") { setChoice(value); return; }
    if (!navigator.geolocation) { setNotice("Location is unavailable. Choose a preset area."); return; }
    setNotice("Finding your location…");
    navigator.geolocation.getCurrentPosition(position => {
      setGps({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      setChoice("current");
      setNotice("");
    }, () => setNotice("Location is unavailable. Choose a preset area."), { timeout: 12000, maximumAge: 60000 });
  }

  useEffect(() => {
    const controller = new AbortController();
    setEventsLoading(true);
    setEventData([]);
    fetch("/api/events?lat=" + origin.latitude + "&lng=" + origin.longitude, { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(result => { if (!controller.signal.aborted) setEventData(Array.isArray(result?.data) ? result.data : []); })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setEventsLoading(false); });
    return () => controller.abort();
  }, [originKey]);

  const allVenues = useMemo(() => {
    const byName = new Map<string, Venue>();
    for (const venue of curatedVenues) byName.set(venue.name.toLowerCase(), venue);
    for (const event of eventData) byName.set(event.venue.name.toLowerCase(), event.venue);
    return [...byName.values()].filter(venue => haversineKm(origin.latitude, origin.longitude, venue.latitude, venue.longitude) <= 15)
      .sort((a,b) => haversineKm(origin.latitude,origin.longitude,a.latitude,a.longitude) - haversineKm(origin.latitude,origin.longitude,b.latitude,b.longitude))
      .slice(0,20);
  }, [eventData, originKey]);

  const visibleVenues = useMemo(() => allVenues.filter(venue =>
    haversineKm(origin.latitude, origin.longitude, venue.latitude, venue.longitude) <= radius), [allVenues, radius, originKey]);
  const matrixKey = originKey + "|" + mode + "|" + allVenues.map(venue => venue.id).join(",");
  const matrixRows = matrix[matrixKey];
  const byVenue = useMemo(() => new Map((matrixRows || []).map(option => [option.id, option])), [matrixRows]);

  useEffect(() => {
    if (!allVenues.length || matrixRows) { setRouteLoading(false); setRouteError(false); return; }
    const controller = new AbortController();
    setRouteLoading(true);
    setRouteError(false);
    const timer = window.setTimeout(() => {
      fetch("/api/travel/matrix", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ origin, mode, targets: allVenues.map(({ id, latitude, longitude }) => ({ id, latitude, longitude })) }),
      })
        .then(async response => { if (!response.ok) throw new Error("Route unavailable"); return response.json(); })
        .then(result => { if (!controller.signal.aborted) setMatrix(old => ({ ...old, [matrixKey]: result.data })); })
        .catch(() => { if (!controller.signal.aborted) setRouteError(true); })
        .finally(() => { if (!controller.signal.aborted) setRouteLoading(false); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [matrixKey, matrixRows]);

  const labels = useMemo(() => Object.fromEntries(visibleVenues.map(venue => [venue.id, displayEta(byVenue.get(venue.id)) ?? ""])), [visibleVenues, byVenue]);
  const selectVenue = useCallback((id: string) => { setSelectedId(id); setFocused(true); }, []);
  const selected = visibleVenues.find(venue => venue.id === selectedId) ?? visibleVenues[0];
  const eventsNearby = eventData.filter(event => haversineKm(origin.latitude, origin.longitude, event.venue.latitude, event.venue.longitude) <= radius);
  const showSamples = choice === "bangi" && !eventsNearby.length && !eventsLoading;
  const [samples] = useState(getSampleEvents);
  const events = (showSamples ? samples.filter(event => haversineKm(origin.latitude, origin.longitude, event.venue.latitude, event.venue.longitude) <= radius) : [...eventsNearby])
    .sort((a,b) => (byVenue.get(a.venue.id)?.durationSeconds ?? Infinity) - (byVenue.get(b.venue.id)?.durationSeconds ?? Infinity) || a.startsAt.localeCompare(b.startsAt));

  return (
    <div className={"travel-screen" + (controlsOpen ? "" : " controls-collapsed")}>
      <header className="travel-heading"><h1>Nearby</h1></header>
      <div id="travel-controls" className="travel-controls" hidden={!controlsOpen}>
      <details className="travel-location">
        <summary aria-label="Choose location">
          <img src="/icons/nearby.png" width="20" height="20" alt="" />
          <span>{choice === "current" ? "Current location" : anchors[choice].name}</span>
          <span className="location-chevron" aria-hidden="true">⌄</span>
        </summary>
        <div className="location-options">
          {(["sunway", "bangi", "current"] as const).map(value =>
            <button key={value} data-location={value} aria-pressed={choice === value} onClick={event => {
              event.currentTarget.closest("details")?.removeAttribute("open");
              chooseLocation(value);
            }}>{value === "current" ? "Use current location" : anchors[value].name}</button>
          )}
        </div>
      </details>
      {notice && <p role="status" className="travel-notice">{notice}</p>}
      <div className="travel-segments" role="group" aria-label="Search radius">
        {radii.map(value => <button key={value} aria-pressed={radius === value} onClick={() => setRadius(value)}>{value} km</button>)}
      </div>
      <div className="travel-segments" role="group" aria-label="Transport mode">
        {(Object.keys(modeLabels) as RouteMode[]).map(value => (
          <button className="transport-button" key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>
            <img src={"/icons/travel/" + value + ".png"} alt="" width="20" height="20" />
            <span>{modeLabels[value]}</span>
          </button>
        ))}
      </div>
      </div>
      <button
        className="travel-controls-handle"
        type="button"
        aria-expanded={controlsOpen}
        aria-controls="travel-controls"
        aria-label={controlsOpen ? "Collapse travel controls" : "Expand travel controls"}
        onClick={() => setControlsOpen(value => !value)}
      >
        <span className="controls-chevron" aria-hidden="true" />
      </button>
      <div className={"travel-map-shell" + (focused ? " focused" : "")}>
        <VenueMap origin={origin} radius={radius} venues={visibleVenues} selectedId={selected?.id ?? null} labels={labels} onSelect={selectVenue} />
        <button className="map-toggle" type="button" onClick={() => setFocused(value => !value)} aria-label={focused ? "Collapse map" : "Expand map"} title={focused ? "Collapse map" : "Expand map"} aria-expanded={focused}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={focused ? "M8 3v5H3 M16 3v5h5 M8 21v-5H3 M16 21v-5h5" : "M3 8V3h5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5"} />
          </svg>
        </button>
      </div>
      {focused && selected && <section className="selected-venue" aria-live="polite">
        <div className="venue-title"><img src="/icons/nearby.png" alt="" width="22" height="22" /><div><h2>{selected.name}</h2><p>{selected.address}</p></div></div>
        <div className="venue-trip"><strong>{displayEta(byVenue.get(selected.id)) ?? (routeLoading ? "Calculating…" : "Time unavailable")}</strong><span>{haversineKm(origin.latitude, origin.longitude, selected.latitude, selected.longitude).toFixed(1)} km away</span></div>
        <a href={byVenue.get(selected.id)?.directionsUrl ?? directionsUrl(origin, selected, mode)} target="_blank" rel="noreferrer" className="travel-primary">Open directions</a>
        <button className="travel-secondary" onClick={() => setFocused(false)}>View upcoming events</button>
      </section>}
      {!visibleVenues.length && <p className="travel-notice">No listed venues within {radius} km. Try a larger radius.</p>}
      {routeError && <p role="status" className="travel-notice">Travel times unavailable. You can still open directions.</p>}
      {!focused && <section className="travel-events">
        <h2>{showSamples ? "Sample upcoming events" : "Upcoming nearby"}</h2>
        {eventsLoading && <p className="travel-notice">Checking for events…</p>}
        {!eventsLoading && !events.length && <p className="travel-notice">No upcoming events published in this area.</p>}
        {events.map(event => <article className="travel-event" key={event.id}>
          <div><h3>{event.title}</h3><p>{event.venue.name}</p><p>{formatEventDate(event)}</p></div>
          <span className="event-status">{event.status === "confirmed" ? "Confirmed" : "Awaiting confirmation"}</span>
          <a href={directionsUrl(origin,event.venue,mode)} target="_blank" rel="noreferrer">{displayEta(byVenue.get(event.venue.id)) ?? "Directions"} ↗</a>
        </article>)}
        <h2>Nearby venues</h2>
        {[...visibleVenues].sort((a,b) => (byVenue.get(a.id)?.durationSeconds ?? Infinity) - (byVenue.get(b.id)?.durationSeconds ?? Infinity)).map(venue =>
          <button className="travel-venue-row" key={venue.id} onClick={() => selectVenue(venue.id)}><span>{venue.name}</span><span>{displayEta(byVenue.get(venue.id)) ?? "View"} ›</span></button>)}
      </section>}
    </div>
  );
}
