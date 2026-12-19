import "leaflet/dist/leaflet.css";
import "./travel.css";
import NearbyTravel from "@/components/travel/nearby-travel";

export default function TravelPage() {
  return <div className="preview"><div className="phone travel-phone">
    <div className="phone-status" aria-hidden="true"><span>9:41</span><span className="island" /></div>
    <main className="screen-content travel-scroll"><NearbyTravel /></main>
    <nav className="bottom-nav" aria-label="Main navigation">
      <a className="nav-item" href="/"><span className="nav-icon"><img src="/icons/home.png" alt="" /></span>Home</a>
      <a className="nav-item active" href="/travel" aria-current="page"><span className="nav-icon"><img src="/icons/nearby.png" alt="" /></span>Nearby</a>
      <span className="nav-item"><span className="nav-icon"><img src="/icons/saved.png" alt="" /></span>Saved</span>
      <span className="nav-item"><span className="nav-icon"><img src="/icons/profile.png" alt="" /></span>Profile</span>
    </nav>
    <div className="home-indicator" aria-hidden="true"><span /></div>
  </div></div>;
}
