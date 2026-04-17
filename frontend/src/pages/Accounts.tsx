import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Account } from "../api";

const SEGMENTS = ["", "smb", "mid-market", "enterprise"];
const HEALTH_STATUSES = ["", "healthy", "at-risk", "churned"];

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [segment, setSegment] = useState("");
  const [health, setHealth] = useState("");
  const [page, setPage] = useState(0);
  const limit = 50;

  useEffect(() => {
    setLoading(true);
    api.accounts({ skip: page * limit, limit, segment: segment || undefined, health_status: health || undefined })
      .then(setAccounts)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [segment, health, page]);

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: "1rem" }}>Accounts</h1>

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: "1rem" }}>
        <select value={segment} onChange={(e) => { setSegment(e.target.value); setPage(0); }} style={selectStyle}>
          {SEGMENTS.map((s) => <option key={s} value={s}>{s || "All segments"}</option>)}
        </select>
        <select value={health} onChange={(e) => { setHealth(e.target.value); setPage(0); }} style={selectStyle}>
          {HEALTH_STATUSES.map((s) => <option key={s} value={s}>{s || "All health"}</option>)}
        </select>
      </div>

      {error && <p style={{ color: "crimson" }}>Error: {error}</p>}

      <div style={{ background: "#fff", borderRadius: 8, border: "1px solid #e5e7eb", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f9fafb" }}>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Email</th>
              <th style={thStyle}>Company</th>
              <th style={thStyle}>Segment</th>
              <th style={thStyle}>Health</th>
              <th style={thStyle}>Created</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: "1rem", color: "#888", textAlign: "center" }}>Loading…</td></tr>
            ) : accounts.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: "1rem", color: "#888", textAlign: "center" }}>No accounts found.</td></tr>
            ) : accounts.map((a) => (
              <tr key={a.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                <td style={tdStyle}>
                  <Link to={`/accounts/${a.id}`} style={{ fontWeight: 500 }}>{a.full_name}</Link>
                </td>
                <td style={tdStyle}>{a.email}</td>
                <td style={tdStyle}>{a.company_name}</td>
                <td style={tdStyle}><SegmentBadge segment={a.segment} /></td>
                <td style={tdStyle}><HealthBadge status={a.health_status} /></td>
                <td style={tdStyle}>{new Date(a.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div style={{ display: "flex", gap: 8, marginTop: "1rem", justifyContent: "flex-end" }}>
        <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} style={btnStyle}>Previous</button>
        <span style={{ padding: "0.4rem 0.75rem", fontSize: 13, color: "#6b7280" }}>Page {page + 1}</span>
        <button disabled={accounts.length < limit} onClick={() => setPage((p) => p + 1)} style={btnStyle}>Next</button>
      </div>
    </div>
  );
}

function SegmentBadge({ segment }: { segment: string }) {
  const colors: Record<string, string> = {
    smb: "#dbeafe",
    "mid-market": "#e9d5ff",
    enterprise: "#d1fae5",
  };
  return (
    <span style={{ background: colors[segment] ?? "#f3f4f6", padding: "2px 8px", borderRadius: 999, fontSize: 12 }}>
      {segment}
    </span>
  );
}

function HealthBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { healthy: "#dcfce7", "at-risk": "#fef9c3", churned: "#fee2e2" };
  return (
    <span style={{ background: colors[status] ?? "#f3f4f6", padding: "2px 8px", borderRadius: 999, fontSize: 12 }}>
      {status}
    </span>
  );
}

const thStyle: React.CSSProperties = {
  textAlign: "left", padding: "0.6rem 1rem", fontSize: 12,
  color: "#6b7280", fontWeight: 600, borderBottom: "1px solid #e5e7eb",
};
const tdStyle: React.CSSProperties = { padding: "0.65rem 1rem" };
const selectStyle: React.CSSProperties = {
  padding: "0.4rem 0.75rem", border: "1px solid #d1d5db",
  borderRadius: 6, fontSize: 13, background: "#fff",
};
const btnStyle: React.CSSProperties = {
  padding: "0.4rem 0.75rem", border: "1px solid #d1d5db",
  borderRadius: 6, fontSize: 13, background: "#fff",
};
