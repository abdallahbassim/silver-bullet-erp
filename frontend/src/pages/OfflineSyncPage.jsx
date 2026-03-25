import React, { useState } from "react";
import { syncQueue, getQueue } from "../utils/offlineQueue";
import { apiFetch } from "../api";

export default function OfflineSyncPage() {
  const [result, setResult] = useState(null);
  const [queue, setQueue] = useState(getQueue());

  async function handleSync() {
    const res = await syncQueue(apiFetch);
    setResult(res);
    setQueue(getQueue());
  }

  return (
    <div className="panel">
      <h3>Offline Sync</h3>

      <p>Pending requests: {queue.length}</p>

      <button className="primary-btn" onClick={handleSync}>
        Sync Now
      </button>

      {result && (
        <div className="success-text">
          Synced: {result.synced}
        </div>
      )}
    </div>
  );
}
