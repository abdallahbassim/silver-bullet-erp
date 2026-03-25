const QUEUE_KEY = "erp_offline_queue";

export function addToQueue(request) {
  const queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
  queue.push({ ...request, timestamp: Date.now() });
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export function getQueue() {
  return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
}

export function clearQueue() {
  localStorage.removeItem(QUEUE_KEY);
}

export async function syncQueue(apiFetch) {
  const queue = getQueue();
  if (!queue.length) return { synced: 0 };

  let success = 0;

  for (const req of queue) {
    try {
      await apiFetch(req.url, {
        method: req.method,
        body: JSON.stringify(req.body),
      });
      success++;
    } catch (e) {
      console.error("Sync failed:", e);
    }
  }

  clearQueue();
  return { synced: success };
}
