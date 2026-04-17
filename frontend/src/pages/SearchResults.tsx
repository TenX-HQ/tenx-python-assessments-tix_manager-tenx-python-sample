import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, type SearchResult } from "../api";

export default function SearchResults() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    setError(null);
    api.search(q)
      .then(setResults)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: "0.5rem" }}>
        Search Results
      </h1>
      {q && (
        <p style={{ color: "#6b7280", marginBottom: "1.25rem", fontSize: 13 }}>
          Showing results for <strong>"{q}"</strong>
        </p>
      )}

      {loading && <p style={{ color: "#888" }}>Searching…</p>}
      {error && <p style={{ color: "crimson" }}>Error: {error}</p>}

      {!loading && !error && results.length === 0 && q && (
        <div style={{ padding: "2rem", textAlign: "center", color: "#9ca3af" }}>
          <p style={{ fontSize: 16, marginBottom: 8 }}>No results found for "{q}"</p>
          <p style={{ fontSize: 13 }}>Try a different search term.</p>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {results.map((r) => (
          <div
            key={r.account_id}
            style={{
              background: "#fff",
              border: "1px solid #e5e7eb",
              borderRadius: 8,
              padding: "1rem 1.25rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <Link
                  to={`/accounts/${r.account_id}`}
                  style={{ fontWeight: 600, fontSize: 15, color: "#1a1a2e" }}
                >
                  {r.full_name}
                </Link>
                <p style={{ color: "#6b7280", fontSize: 13, marginTop: 2 }}>
                  {r.email} · {r.company_name}
                </p>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <SegmentBadge segment={r.segment} />
                <HealthBadge status={r.health_status} />
              </div>
            </div>
            {r.snippet && (
              <p style={{
                marginTop: "0.65rem",
                fontSize: 13,
                color: "#374151",
                background: "#f9fafb",
                padding: "0.5rem 0.75rem",
                borderRadius: 4,
                borderLeft: "3px solid #d1d5db",
              }}>
                {r.snippet}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function SegmentBadge({ segment }: { segment: string }) {
  const colors: Record<string, string> = { smb: "#dbeafe", "mid-market": "#e9d5ff", enterprise: "#d1fae5" };
  return <span style={{ background: colors[segment] ?? "#f3f4f6", padding: "2px 8px", borderRadius: 999, fontSize: 12 }}>{segment}</span>;
}

function HealthBadge({ status }: { status: string }) {
  const colors: Record<string, string> = { healthy: "#dcfce7", "at-risk": "#fef9c3", churned: "#fee2e2" };
  return <span style={{ background: colors[status] ?? "#f3f4f6", padding: "2px 8px", borderRadius: 999, fontSize: 12 }}>{status}</span>;
}
