import { type KeyboardEvent } from "react";

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSearch: (q: string) => void;
  placeholder?: string;
}

export default function SearchBar({ value, onChange, onSearch, placeholder = "Search accounts, tickets, notes…" }: Props) {
  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") onSearch(value);
  }

  return (
    <div style={{ display: "flex", gap: 8, flex: 1, maxWidth: 520 }}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKey}
        placeholder={placeholder}
        style={{
          flex: 1,
          padding: "0.5rem 0.75rem",
          border: "1px solid #d1d5db",
          borderRadius: 6,
          fontSize: 14,
          outline: "none",
        }}
      />
      <button
        onClick={() => onSearch(value)}
        style={{
          padding: "0.5rem 1rem",
          background: "#4361ee",
          color: "#fff",
          border: "none",
          borderRadius: 6,
          fontSize: 14,
          fontWeight: 500,
        }}
      >
        Search
      </button>
    </div>
  );
}
