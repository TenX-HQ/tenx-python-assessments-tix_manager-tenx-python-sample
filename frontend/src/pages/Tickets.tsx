import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Ticket } from "../api";

const STATUSES = ["", "open", "in_progress", "resolved", "closed"];
const PRIORITIES = ["", "low", "medium", "high", "critical"];

export default function Tickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [page, setPage] = useState(0);
  const limit = 50;

  useEffect(() => {
    setLoading(true);
    api.tickets({ skip: page * limit, limit, status: status || undefined, priority: priority || undefined })
      .then(setTickets)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [status, priority, page]);

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: "1rem" }}>Tickets</h1>

      <div style={{ display: "flex", gap: 8, marginBottom: "1rem" }}>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} style={selectStyle}>
          {STATUSES.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
        </select>
        <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(0); }} style={selectStyle}>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p || "All priorities"}</option>)}
        </select>
      </div>

      {error && <p style={{ color: "crimson" }}>Error: {error}</p>}

      <div style={{ background: "#fff", borderRadius: 8, border: "1px solid #e5e7eb", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f9fafb" }}>
              <th style={thStyle}>Title</th>
              <th style={thStyle}>Account</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Priority</th>
              <th style={thStyle}>Created</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: "1rem", color: "#888", textAlign: "center" }}>Loading…</td></tr>
            ) : tickets.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: "1rem", color: "#888", textAlign: "center" }}>No tickets found.</td></tr>
            ) : tickets.map((t) => (
              <tr key={t.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                <td style={tdStyle}>{t.title}</td>
                <td style={tdStyle}>
                  <Link to={`/accounts/${t.account_id}`} style={{ color: "#4361ee" }}>#{t.account_id}</Link>
                </td>
                <td style={tdStyle}><StatusBadge status={t.status} /></td>
                <td style={tdStyle}><PriorityBadge priority={t.priority} /></td>
                <td style={tdStyle}>{new Date(t.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: "1rem", justifyContent: "flex-end" }}>
        <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} style={btnStyle}>Previous</button>
        <span style={{ padding: "0.4rem 0.75rem", fontSize: 13, color: "#6b7280" }}>Page {page + 1}</span>
        <button disabled={tickets.length < limit} onClick={() => setPage((p) => p + 1)} style={btnStyle}>Next</button>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { open: "#dbeafe", in_progress: "#fef9c3", resolved: "#dcfce7", closed: "#f3f4f6" };
  return <span style={{ background: colors[status] ?? "#f3f4f6", padding: "2px 8px", borderRadius: 999, fontSize: 12 }}>{status.replace("_", " ")}</span>;
}

function PriorityBadge({ priority }: { priority: string }) {
  const colors: Record<string, string> = { low: "#f3f4f6", medium: "#fef9c3", high: "#fed7aa", critical: "#fee2e2" };
  return <span style={{ background: colors[priority] ?? "#f3f4f6", padding: "2px 8px", borderRadius: 999, fontSize: 12 }}>{priority}</span>;
}

const thStyle: React.CSSProperties = {
  textAlign: "left", padding: "0.6rem 1rem", fontSize: 12, color: "#6b7280", fontWeight: 600, borderBottom: "1px solid #e5e7eb",
};
const tdStyle: React.CSSProperties = { padding: "0.65rem 1rem" };
const selectStyle: React.CSSProperties = {
  padding: "0.4rem 0.75rem", border: "1px solid #d1d5db", borderRadius: 6, fontSize: 13, background: "#fff",
};
const btnStyle: React.CSSProperties = {
  padding: "0.4rem 0.75rem", border: "1px solid #d1d5db", borderRadius: 6, fontSize: 13, background: "#fff",
};
