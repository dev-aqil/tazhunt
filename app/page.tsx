"use client";

import { useState } from "react";

const tabs = [
  { name: "Home", icon: "/icons/home.png" },
  { name: "Nearby", icon: "/icons/nearby.png" },
  { name: "Saved", icon: "/icons/saved.png" },
  { name: "Profile", icon: "/icons/profile.png" },
] as const;

export default function Home() {
  const [active, setActive] = useState<(typeof tabs)[number]["name"]>("Home");
  return (
    <div className="preview">
      <div className="phone">
        <div className="phone-status" aria-hidden="true">
          <span>9:41</span>
          <span className="island" />
          <div className="status-symbols">
            <span className="signal"><i /><i /><i /><i /></span>
            <span className="wifi" />
            <span className="battery" />
          </div>
        </div>
        <main className="screen-content" aria-label={active} />
        <nav className="bottom-nav" aria-label="Main navigation">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.name}
              aria-current={active === tab.name ? "page" : undefined}
              onClick={() => setActive(tab.name)}
              className={active === tab.name ? "nav-item active" : "nav-item"}
            >
              <span className="nav-icon"><img src={tab.icon} alt="" width={24} height={24} /></span>
              <span>{tab.name}</span>
            </button>
          ))}
        </nav>
        <div className="home-indicator" aria-hidden="true"><span /></div>
      </div>
    </div>
  );
}
