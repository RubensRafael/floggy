import { useEffect, useRef, useState } from "react";
import { FlagClient } from "floggy-flags";

const SUBJECT_ID_KEY = "floggy-demo-subject-id";

function getOrCreateSubjectId(): string {
  const existing = localStorage.getItem(SUBJECT_ID_KEY);
  if (existing) return existing;

  const id = crypto.randomUUID();
  localStorage.setItem(SUBJECT_ID_KEY, id);
  return id;
}

// Ticks every few seconds so the UI reflects the client's background
// refresh (the SDK has no change-subscription API — it just mutates an
// internal cache on an interval).
export function useFlagClient() {
  const clientRef = useRef<FlagClient | null>(null);
  const [ready, setReady] = useState(false);
  const [, setTick] = useState(0);
  const [subjectId, setSubjectId] = useState(getOrCreateSubjectId);

  useEffect(() => {
    const client = new FlagClient({
      serverUrl: import.meta.env.VITE_FLOGGY_SERVER_URL,
      secretKey: import.meta.env.VITE_FLOGGY_SECRET_KEY,
      applicationId: import.meta.env.VITE_FLOGGY_APP_ID,
      refreshIntervalMs: 30000,
    });
    clientRef.current = client;

    client.init().then(() => setReady(true));
    const interval = setInterval(() => setTick((t) => t + 1), 5000);

    return () => {
      clearInterval(interval);
      client.destroy();
    };
  }, []);

  function resetSubjectId() {
    const id = crypto.randomUUID();
    localStorage.setItem(SUBJECT_ID_KEY, id);
    setSubjectId(id);
  }

  return { client: clientRef.current, ready, subjectId, resetSubjectId };
}
