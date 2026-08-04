import { NavLink, Outlet } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import HelmMark from "./HelmMark";
import { LEAGUE_NAME } from "../config";

const NAV_ITEMS = [
  { to: "/", label: "This Week", end: true },
  { to: "/standings", label: "Standings" },
  { to: "/history", label: "History" },
  { to: "/trophies", label: "Trophies" },
  { to: "/managers", label: "Managers" },
];

export default function Layout({ lastUpdated, onRefresh }) {
  return (
    <div className="min-h-screen bg-helm-bg text-helm-text font-body">
      <header className="sticky top-0 z-30 bg-helm-bg/90 backdrop-blur border-b border-helm-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
              <HelmMark size={26} className="text-helm-gold" />
              <span className="font-display text-xl sm:text-2xl tracking-wide text-helm-text">
                {LEAGUE_NAME.toUpperCase()}
              </span>
            </NavLink>

            <button
              onClick={onRefresh}
              className="hidden sm:flex items-center gap-1.5 text-[11px] text-helm-muted hover:text-helm-gold transition-colors font-mono"
              title="Refresh now"
            >
              <RefreshCw size={12} />
              {lastUpdated ? `Updated ${formatTime(lastUpdated)}` : "Loading"}
            </button>
          </div>
          <nav className="flex gap-1 pb-2 overflow-x-auto no-scrollbar">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-helm-gold text-helm-bg font-semibold"
                      : "text-helm-muted hover:text-helm-text hover:bg-helm-surface"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-center text-xs text-helm-muted">
        <p>{LEAGUE_NAME} · Built from live Sleeper league data, refreshed automatically.</p>
      </footer>
    </div>
  );
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
