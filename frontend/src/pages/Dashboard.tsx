import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Account, type Ticket } from "../api";

export default function Dashboard() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.accounts({ limit: 5 }),
      api.tickets({ limit: 5 }),
    ])
      .then(([accs, tix]) => {
        setAccounts(accs);
        setTickets(tix);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ color: "#888" }}>Loading…</p>;
  if (error) return <p style={{ color: "crimson" }}>Error: {error}</p>;

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: "1.5rem" }}>Dashboard</h1>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* Recent Accounts */}
        <section style={cardStyle}>
          <div style={cardHeader}>
            <span style={{ fontWeight: 600 }}>Recent Accounts</span>
            <Link to="/accounts" style={{ fontSize: 12, color: "#4361ee" }}>View all</Link>
          </div>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Company</th>
                <th style={thStyle}>Health</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td style={tdStyle}>
                    <Link to={`/accounts/${a.id}`}>{a.full_name}</Link>
                  </td>
                  <td style={tdStyle}>{a.company_name}</td>
                  <td style={tdStyle}>
                    <HealthBadge status={a.health_status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Recent Tickets */}
        <section style={cardStyle}>
          <div style={cardHeader}>
            <span style={{ fontWeight: 600 }}>Recent Tickets</span>
            <Link to="/tickets" style={{ fontSize: 12, color: "#4361ee" }}>View all</Link>
          </div>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Title</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Priority</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td style={tdStyle}>{t.title}</td>
                  <td style={tdStyle}><StatusBadge status={t.status} /></td>
                  <td style={tdStyle}><PriorityBadge priority={t.priority} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

function HealthBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    healthy: "#dcfce7",
    "at-risk": "#fef9c3",
    churned: "#fee2e2",
  };
  return (
    <span style={{
      background: colors[status] ?? "#f3f4f6",
      padding: "2px 8px",
      borderRadius: 999,
      fontSize: 12,
      fontWeight: 500,
    }}>
      {status}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    open: "#dbeafe",
    in_progress: "#fef9c3",
    resolved: "#dcfce7",
    closed: "#f3f4f6",
  };
  return (
    <span style={{
      background: colors[status] ?? "#f3f4f6",
      padding: "2px 8px",
      borderRadius: 999,
      fontSize: 12,
    }}>
      {status.replace("_", " ")}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const colors: Record<string, string> = {
    low: "#f3f4f6",
    medium: "#fef9c3",
    high: "#fed7aa",
    critical: "#fee2e2",
  };
  return (
    <span style={{
      background: colors[priority] ?? "#f3f4f6",
      padding: "2px 8px",
      borderRadius: 999,
      fontSize: 12,
    }}>
      {priority}
    </span>
  );
}

const cardStyle: React.CSSProperties = {
  background: "#fff",
  borderRadius: 8,
  border: "1px solid #e5e7eb",
  overflow: "hidden",
};

const cardHeader: React.CSSProperties = {
  padding: "0.75rem 1rem",
  borderBottom: "1px solid #e5e7eb",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const tableStyle: React.CSSProperties = {
  width: "100%",
  borderCollapse: "collapse",
};

const thStyle: React.CSSProperties = {
  textAlign: "left",
  padding: "0.5rem 1rem",
  fontSize: 12,
  color: "#6b7280",
  fontWeight: 600,
  borderBottom: "1px solid #f3f4f6",
};

const tdStyle: React.CSSProperties = {
  padding: "0.6rem 1rem",
  borderBottom: "1px solid #f9fafb",
};
