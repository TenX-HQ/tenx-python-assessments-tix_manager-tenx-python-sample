import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, type AccountDetail as AccountDetailType } from "../api";

type Tab = "notes" | "tickets";

export default function AccountDetail() {
  const { id } = useParams<{ id: string }>();
  const [account, setAccount] = useState<AccountDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("notes");

  useEffect(() => {
    if (!id) return;
    api.account(Number(id))
      .then(setAccount)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p style={{ color: "#888" }}>Loading…</p>;
  if (error) return <p style={{ color: "crimson" }}>Error: {error}</p>;
  if (!account) return null;

  return (
    <div>
      <div style={{ marginBottom: "1rem" }}>
        <Link to="/accounts" style={{ fontSize: 13, color: "#6b7280" }}>← Accounts</Link>
      </div>

      {/* Account header */}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, padding: "1.25rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700 }}>{account.full_name}</h1>
            <p style={{ color: "#6b7280", marginTop: 4 }}>{account.email}</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Badge text={account.segment} />
            <HealthBadge status={account.health_status} />
          </div>
        </div>
        <div style={{ marginTop: "1rem", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem" }}>
          <Field label="Company" value={account.company_name} />
          <Field label="Segment" value={account.segment} />
          <Field label="Member since" value={new Date(account.created_at).toLocaleDateString()} />
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid #e5e7eb", marginBottom: "1rem" }}>
        {(["notes", "tickets"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: "0.6rem 1.25rem",
              border: "none",
              background: "transparent",
              fontWeight: tab === t ? 600 : 400,
              color: tab === t ? "#4361ee" : "#6b7280",
              borderBottom: tab === t ? "2px solid #4361ee" : "2px solid transparent",
              marginBottom: -1,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)} ({t === "notes" ? account.notes.length : account.tickets.length})
          </button>
        ))}
      </div>

      {/* Notes tab */}
      {tab === "notes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {account.notes.length === 0 ? (
            <p style={{ color: "#9ca3af" }}>No notes yet.</p>
          ) : account.notes.map((n) => (
            <div key={n.id} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 6, padding: "0.85rem 1rem" }}>
              <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 6 }}>
                {new Date(n.created_at).toLocaleString()}
              </p>
              <p style={{ lineHeight: 1.6 }}>{n.content}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tickets tab */}
      {tab === "tickets" && (
        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f9fafb" }}>
                <th style={thStyle}>Title</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Priority</th>
                <th style={thStyle}>Created</th>
              </tr>
            </thead>
            <tbody>
              {account.tickets.length === 0 ? (
                <tr><td colSpan={4} style={{ padding: "1rem", color: "#9ca3af", textAlign: "center" }}>No tickets.</td></tr>
              ) : account.tickets.map((t) => (
                <tr key={t.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                  <td style={tdStyle}>{t.title}</td>
                  <td style={tdStyle}><StatusBadge status={t.status} /></td>
                  <td style={tdStyle}><PriorityBadge priority={t.priority} /></td>
                  <td style={tdStyle}>{new Date(t.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={{ fontSize: 11, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
      <p style={{ marginTop: 2, fontWeight: 500 }}>{value}</p>
    </div>
  );
}

function Badge({ text }: { text: string }) {
  return <span style={{ background: "#e9d5ff", padding: "2px 10px", borderRadius: 999, fontSize: 12 }}>{text}</span>;
}

function HealthBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { healthy: "#dcfce7", "at-risk": "#fef9c3", churned: "#fee2e2" };
  return <span style={{ background: colors[status] ?? "#f3f4f6", padding: "2px 10px", borderRadius: 999, fontSize: 12 }}>{status}</span>;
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
  textAlign: "left", padding: "0.6rem 1rem", fontSize: 12, color: "#6b7280", fontWeight: 600,
};
const tdStyle: React.CSSProperties = { padding: "0.65rem 1rem" };
