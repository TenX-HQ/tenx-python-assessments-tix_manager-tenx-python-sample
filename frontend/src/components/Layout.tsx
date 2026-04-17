import { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import SearchBar from "./SearchBar";

export default function Layout() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  function handleSearch(q: string) {
    if (q.trim()) {
      navigate(`/search?q=${encodeURIComponent(q.trim())}`);
    }
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Sidebar */}
      <aside style={{
        width: 220,
        background: "#1a1a2e",
        color: "#e0e0e0",
        display: "flex",
        flexDirection: "column",
        padding: "1.5rem 0",
        flexShrink: 0,
      }}>
        <div style={{ padding: "0 1.25rem 1.5rem", borderBottom: "1px solid #2d2d44" }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: "#fff", letterSpacing: "-0.5px" }}>
            PulseDesk
          </span>
          <span style={{ fontSize: 11, color: "#888", display: "block", marginTop: 2 }}>
            Operations Dashboard
          </span>
        </div>
        <nav style={{ marginTop: "1rem", flex: 1 }}>
          {[
            { to: "/", label: "Dashboard" },
            { to: "/accounts", label: "Accounts" },
            { to: "/tickets", label: "Tickets" },
          ].map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              style={{
                display: "block",
                padding: "0.55rem 1.25rem",
                color: "#c0c0d0",
                fontSize: 14,
                borderRadius: 0,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#2d2d44")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Topbar */}
        <header style={{
          background: "#fff",
          borderBottom: "1px solid #e5e7eb",
          padding: "0.75rem 1.5rem",
          display: "flex",
          alignItems: "center",
          gap: "1rem",
        }}>
          <SearchBar value={query} onChange={setQuery} onSearch={handleSearch} />
        </header>

        {/* Page content */}
        <main style={{ flex: 1, padding: "1.5rem", overflowY: "auto" }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
