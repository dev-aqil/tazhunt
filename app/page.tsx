"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import type { ApiResponse, Coordinates, EventListItem, TazkirahEvent, TravelOption } from "@/lib/contracts";
import { getBrowserSupabase, hasSupabaseConfig } from "@/lib/supabase/browser";
import { listOrganizerEvents } from "@/lib/organizer/store";
import { haversineKm, toMalaysiaDate } from "@/lib/validation";
import "./student.css";
import ProfileRewards from "@/components/rewards/ProfileRewards";

const tabs = [
  {name:"Home",icon:"/icons/home.png"}, {name:"Nearby",icon:"/icons/nearby.png"},
  {name:"Saved",icon:"/icons/saved.png"}, {name:"Profile",icon:"/icons/profile.png"}
] as const;
type Tab = typeof tabs[number]["name"];
const live = hasSupabaseConfig && process.env.NEXT_PUBLIC_USE_API !== "false";
const campuses = [
  {name:"IIUM Gombak",latitude:3.2508,longitude:101.7346},
  {name:"Sunway University",latitude:3.0677,longitude:101.6019},
  {name:"Bandar Baru Bangi",latitude:2.959,longitude:101.757}
];
const demoAnchor = {name:"Kampus Utama",latitude:3.1225,longitude:101.6566};
const venueLabel = (name: string) => name.replace(/\s*\(demo\)/gi, "");
const mosqueIllustrations = ["/brand/mosque-placeholder.png", "/brand/mosque-blue.png", "/brand/mosque-red.png"];
const labels = {draft:"Draft",published:"Awaiting confirmation",confirmed:"Confirmed",changed:"Updated - reconfirmation needed",cancelled:"Cancelled",completed:"Completed"};
const tz = new Intl.DateTimeFormat("en-MY",{timeZone:"Asia/Kuala_Lumpur",dateStyle:"medium",timeStyle:"short"});
const listed = (e:TazkirahEvent) => ["published","confirmed","changed"].includes(e.status) && Date.parse(e.startsAt)>=Date.now();

async function request<T>(path:string,init?:RequestInit):Promise<T> {
  const response=await fetch(path,init);
  const body=await response.json() as ApiResponse<T>;
  if(!response.ok || body.error) throw new Error(body.error?.message ?? "Request failed.");
  return body.data as T;
}
async function authHeaders() {
  const {data,error}=await getBrowserSupabase().auth.getSession();
  if(error || !data.session) throw new Error("Sign in to save events.");
  return {Authorization:"Bearer "+data.session.access_token};
}
function mapUrl(point:Coordinates) {
  const {latitude:y,longitude:x}=point;
  return "https://www.openstreetmap.org/export/embed.html?bbox="+[x-.018,y-.012,x+.018,y+.012].join("%2C")+"&layer=mapnik&marker="+y+"%2C"+x;
}
function directions(origin:Coordinates,venue:Coordinates,mode:string) {
  return "https://www.google.com/maps/dir/?api=1&origin="+origin.latitude+","+origin.longitude+"&destination="+venue.latitude+","+venue.longitude+"&travelmode="+mode;
}

export default function Home() {
  const [tab,setTab]=useState<Tab>("Home");
  const [origin,setOrigin]=useState<Coordinates>(live?campuses[0]:demoAnchor);
  const [location,setLocation]=useState(live?campuses[0].name:demoAnchor.name);
  const [radius,setRadius]=useState(5);
  const [query,setQuery]=useState("");
  const [date,setDate]=useState("");
  const [map,setMap]=useState(false);
  const [pin,setPin]=useState<Coordinates|null>(null);
  const [events,setEvents]=useState<EventListItem[]>([]);
  const [saved,setSaved]=useState<TazkirahEvent[]>([]);
  const [selected,setSelected]=useState<TazkirahEvent|null>(null);
  const [session,setSession]=useState<Session|null>(null);
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [travel,setTravel]=useState(false);
  const [routes,setRoutes]=useState<TravelOption[]|null>(null);
  const requestVersion=useRef(0);
  const refresh=useCallback(async()=>{
    const version=++requestVersion.current;
    setLoading(true);setError("");
    try{
      const params=new URLSearchParams({lat:String(origin.latitude),lng:String(origin.longitude)});
      if(tab==="Nearby")params.set("radiusKm",String(radius));
      if(query.trim())params.set("q",query.trim());
      if(date)params.set("date",date);
      if(live) {const result=await request<EventListItem[]>("/api/events?"+params);if(version===requestVersion.current)setEvents(result);}
      else {
        const all=await listOrganizerEvents();
        if(version===requestVersion.current)setEvents(all.filter(listed).map(e=>({...e,distanceKm:haversineKm(origin.latitude,origin.longitude,e.venue.latitude,e.venue.longitude)})).filter(e=>(tab!=="Nearby"||e.distanceKm<=radius)&&(!query||[e.title,e.speaker,e.topic,e.venue.name].join(" ").toLowerCase().includes(query.toLowerCase()))&&(!date||toMalaysiaDate(e.startsAt)===date)));
      }
    }catch(e){if(version===requestVersion.current){setEvents([]);setError(e instanceof Error?e.message:"Could not load events.");}}
    finally{if(version===requestVersion.current)setLoading(false);}
  },[origin,tab,radius,query,date]);
  useEffect(()=>{const timer=setTimeout(refresh,180);return()=>{clearTimeout(timer);++requestVersion.current}},[refresh]);
  useEffect(()=>{
    if(!live)return;
    const {data:{subscription}}=getBrowserSupabase().auth.onAuthStateChange((_event,next)=>setSession(next));
    return()=>subscription.unsubscribe();
  },[]);
  const refreshSaved=useCallback(async()=>{
    try{
      if(live) {
        if(!session){setSaved([]);return;}
        setSaved(await request<TazkirahEvent[]>("/api/saved-events",{headers:await authHeaders()}));
      }else{
        const ids=JSON.parse(localStorage.getItem("tazhunt.student.saved")||"[]") as string[];
        setSaved((await listOrganizerEvents()).filter(e=>ids.includes(e.id)&&e.status!=="draft"));
      }
    }catch(e){setNotice(e instanceof Error?e.message:"Could not load saved events.");}
  },[session]);
  useEffect(()=>{void refreshSaved()},[refreshSaved,tab]);
  useEffect(()=>{const listener=()=>{void refresh();void refreshSaved();if(selected&&live)void request<TazkirahEvent>("/api/events/"+selected.id).then(event=>setSelected(old=>old?.id===event.id?event:old)).catch(()=>setNotice("Event details could not be refreshed."))};window.addEventListener("focus",listener);window.addEventListener("storage",listener);return()=>{window.removeEventListener("focus",listener);window.removeEventListener("storage",listener)}},[refresh,refreshSaved,selected]);
  const sorted=useMemo(()=>tab==="Nearby"?[...events].sort((a,b)=>(a.distanceKm??Infinity)-(b.distanceKm??Infinity)):events,[events,tab]);
  const primary=selected?.venue??pin??sorted[0]?.venue??origin;
  function navigate(next:Tab){setSelected(null);setTravel(false);setRoutes(null);setNotice("");setTab(next);}
  function chooseLocation(name:string){
    if(name==="current"){
      if(!navigator.geolocation){setNotice("Location unavailable. Choose a campus.");return;}
      setNotice("Finding your location...");
      navigator.geolocation.getCurrentPosition(({coords})=>{setOrigin({latitude:coords.latitude,longitude:coords.longitude});setLocation("Current location");setPin(null);setNotice("")},()=>setNotice("Location unavailable. Your selected campus is still active."),{timeout:10000});
      return;
    }
    const point=[...campuses,demoAnchor].find(c=>c.name===name);
    if(point){setOrigin({latitude:point.latitude,longitude:point.longitude});setLocation(name);setPin(null);setNotice("");}
  }
  async function openEvent(event:TazkirahEvent){setTravel(false);setRoutes(null);setSelected(event);if(live){try{const latest=await request<TazkirahEvent>("/api/events/"+event.id);setSelected(old=>old?.id===latest.id?latest:old)}catch(e){setNotice(e instanceof Error?e.message:"Could not refresh event.");}}}
  async function toggleSave(event:TazkirahEvent){
    if(busy)return;
    if(live&&!session){setNotice("Sign in from Profile to save events across devices.");return;}
    setBusy(true);setNotice("");
    try{
      const exists=saved.some(e=>e.id===event.id);
      if(live)await request("/api/saved-events/"+event.id,{method:exists?"DELETE":"PUT",headers:await authHeaders()});
      else {const ids=saved.map(e=>e.id);localStorage.setItem("tazhunt.student.saved",JSON.stringify(exists?ids.filter(id=>id!==event.id):[...ids,event.id]));}
      await refreshSaved();
    }catch(e){setNotice(e instanceof Error?e.message:"Could not save event.");}finally{setBusy(false);}
  }
  async function openTravel(event:TazkirahEvent){
    setTravel(true);setRoutes(null);
    try{setRoutes(await request<TravelOption[]>("/api/travel",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({origin,destination:{latitude:event.venue.latitude,longitude:event.venue.longitude}})}));}
    catch{setRoutes([]);}
  }
  async function signIn(e:React.FormEvent){e.preventDefault();setBusy(true);setNotice("");try{const {error}=await getBrowserSupabase().auth.signInWithPassword({email:email.trim(),password});if(error)throw error;setPassword("");}catch(e){setNotice(e instanceof Error?e.message:"Could not sign in.");}finally{setBusy(false);}}
  function card(e:TazkirahEvent,distance?:number|null){return <article className="student-card" key={e.id}><button className="student-card-link" onClick={()=>openEvent(e)}><img className="student-venue-photo" src={e.venue.photoUrl || mosqueIllustrations[Array.from(e.id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % mosqueIllustrations.length]} alt={e.venue.photoUrl?venueLabel(e.venue.name):"AI-generated mosque illustration"} loading="lazy"/><div className="student-card-copy"><span className={"student-badge "+e.status}>{labels[e.status]}</span><h3>{e.title}</h3><p>{venueLabel(e.venue.name)}{distance!=null?" · "+distance.toFixed(1)+" km":""}</p><p>{tz.format(new Date(e.startsAt))}{e.speaker?" · "+e.speaker:""}</p></div></button><button className="student-save" aria-label={saved.some(s=>s.id===e.id)?"Remove saved event":"Save event"} disabled={busy} onClick={()=>toggleSave(e)}>{saved.some(s=>s.id===e.id)?"Saved":"Save"}</button></article>}
  return <div className="preview"><div className="phone"><div className="phone-status" aria-hidden="true"><span>9:41</span><span className="island"/><div className="status-symbols"><span className="signal"><i/><i/><i/><i/></span><span className="wifi"/><span className="battery"/></div></div>
    <main className="screen-content student-scroll" aria-label={tab}>
      {notice&&<p className="student-notice" role="status">{notice}<button onClick={()=>setNotice("")}>Dismiss</button></p>}
      {selected?<><button className="student-back" onClick={()=>{if(travel){setTravel(false);setRoutes(null)}else setSelected(null)}}>‹ Back</button>
        {travel?<><h1>Travel to event</h1><p className="student-muted">{location} → {venueLabel(selected.venue.name)}</p><iframe className="student-map" title="Destination map" src={mapUrl(selected.venue)} loading="lazy"/><h2>Travel options</h2>{routes===null&&<p role="status">Checking routes...</p>}{routes?.map(r=><div key={r.mode} className="student-route"><strong>{r.mode}</strong><span>{r.available&&r.durationSeconds!==null?Math.max(1,Math.round(r.durationSeconds/60))+" min":"ETA unavailable"}</span></div>)}{routes?.length===0&&<p className="student-muted">Route estimates unavailable. Open directions to plan your journey.</p>}<div className="student-actions">{(["walking","driving","transit"] as const).map(m=><a key={m} className="student-button secondary" target="_blank" rel="noreferrer" href={directions(origin,selected.venue,m)}>{m[0].toUpperCase()+m.slice(1)} directions ↗</a>)}</div></>:<><h1>{selected.title}</h1>{selected.posterUrl&&<img className="student-detail-poster" src={selected.posterUrl} alt="Event poster"/>}<span className={"student-badge "+selected.status}>{labels[selected.status]}</span>{selected.lastConfirmedAt&&<p className="student-muted">Last confirmed: {tz.format(new Date(selected.lastConfirmedAt))}</p>}<div className="student-card student-detail"><h2>{venueLabel(selected.venue.name)}</h2><p>{selected.venue.address.replace(/^Jalan Demo 1,\s*/i, "")}</p><p>{tz.format(new Date(selected.startsAt))}</p><p>{selected.speaker??"Speaker to be announced"}</p><p>{venueLabel(selected.organization.name)}{selected.organization.verified?" · Verified organizer":""}</p><p>{selected.description}</p><p className="student-muted">Updated {tz.format(new Date(selected.updatedAt))}</p></div><button className="student-button secondary" disabled={busy} onClick={()=>toggleSave(selected)}>{saved.some(e=>e.id===selected.id)?"Remove from saved":"Save event"}</button>{selected.status!=="cancelled"&&selected.status!=="completed"&&<button className="student-button" onClick={()=>openTravel(selected)}>Compare travel options</button>}</>}
      </>:tab==="Home"||tab==="Nearby"?<>
        <header className="student-head"><div><h1 className={tab==="Home"?"student-brand":undefined}>{tab==="Home"?<><img src="/brand/tazhunt-icon.svg" alt="" width={38} height={38}/>TazHunt</>:"Find nearby"}</h1><p className="student-muted">{tab==="Home"?"Find knowledge. Gather together.":"Find events within your area."}</p></div><button className="student-round" onClick={refresh} aria-label="Refresh events">↻</button></header>
        <label className="student-label">Location<select value={location} onChange={e=>chooseLocation(e.target.value)}>{[...campuses,...(!live?[demoAnchor]:[])].map(c=><option key={c.name}>{c.name}</option>)}<option value="current">Use current location</option>{location==="Current location"&&<option>Current location</option>}</select></label>
        <input className="student-search" aria-label="Search events" placeholder="Search events, mosques, speakers" value={query} onChange={e=>setQuery(e.target.value)}/>
        <div className="student-chips">{[["","All dates"],[toMalaysiaDate(new Date().toISOString()),"Today"],[toMalaysiaDate(new Date(Date.now()+86400000).toISOString()),"Tomorrow"]].map(([v,label])=><button key={label} className={date===v?"chosen":""} onClick={()=>setDate(v)}>{label}</button>)}</div>
        {tab==="Home"?<button className="student-button" onClick={()=>navigate("Nearby")}>Find nearby events</button>:<><div className="student-chips">{[1,3,5,10].map(n=><button className={radius===n?"chosen":""} key={n} onClick={()=>{setRadius(n);setPin(null)}}>{n} km</button>)}</div><div className="student-chips"><button className={!map?"chosen":""} onClick={()=>setMap(false)}>List</button><button className={map?"chosen":""} onClick={()=>setMap(true)}>Map</button></div>{map&&<><iframe className="student-map" src={mapUrl(primary)} loading="lazy" title="Nearby venue map"/><p className="student-muted">Select an event location to center the map.</p>{sorted.map(e=><button key={e.id} className="student-location" onClick={()=>setPin(e.venue)}>{venueLabel(e.venue.name)} · {e.distanceKm?.toFixed(1)} km</button>)}</>}</>}
        <h2>{tab==="Home"?"Upcoming events":"Nearby events"}</h2>
        {loading?<p role="status">Loading events...</p>:error?<div className="student-card"><p role="alert">{error}</p><button className="student-button secondary" onClick={refresh}>Try again</button></div>:sorted.length?sorted.map(e=>card(e,e.distanceKm)):<p className="student-muted">No events found. Try another date, location or radius.</p>}
      </>:tab==="Saved"?<><h1>Saved events</h1>{live&&!session?<><p>Sign in to save events across devices.</p><button className="student-button" onClick={()=>navigate("Profile")}>Sign in</button></>:saved.length?saved.map(e=>card(e)):<p className="student-muted">Your saved events will appear here.</p>}</>:<><h1>Profile</h1><ProfileRewards onFindNearby={()=>navigate("Nearby")}/>{live?(session?<><p>{session.user.email}</p><button className="student-button secondary" onClick={async()=>{await getBrowserSupabase().auth.signOut();setSaved([])}}>Sign out</button></>:<form onSubmit={signIn}><label className="student-label">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="student-label">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy} className="student-button" type="submit">{busy?"Signing in...":"Sign in"}</button></form>):<p className="student-muted">Saved events stay in this browser.</p>}<a className="student-button secondary" href="/organizer">Mosque organizer dashboard ↗</a></>}
    </main>
    <nav className="bottom-nav" aria-label="Main navigation">{tabs.map(t=><button type="button" key={t.name} aria-current={tab===t.name?"page":undefined} onClick={()=>navigate(t.name)} className={tab===t.name?"nav-item active":"nav-item"}><span className="nav-icon"><img src={t.icon} alt="" width={24} height={24}/></span><span>{t.name}</span></button>)}</nav><div className="home-indicator" aria-hidden="true"><span/></div>
  </div></div>;
}
