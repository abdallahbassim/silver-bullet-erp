import React from "react";

export default function ErrorBanner({ error }) {
  if (!error) return null;
  return (
    <div style={{ background: "#fee", color: "#900", padding: 10, marginBottom: 10, borderRadius: 6 }}>
      {error}
    </div>
  );
}
