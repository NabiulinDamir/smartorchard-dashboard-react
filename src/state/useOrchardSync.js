import { useEffect, useRef, useState } from 'react';
import { load } from '../services/backendRepository.js';

export function useOrchardSync(paused) {
  const [loadedData, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const revision = useRef(null);
  const writes = useRef(0);
  const generation = useRef(0);

  useEffect(() => {
    if (paused) return;
    let disposed = false, busy = false;
    const controller = new AbortController();
    async function refresh(initial = false) {
      if (disposed || busy || writes.current || (!initial && document.hidden)) return;
      const start = generation.current;
      busy = true;
      try {
        const result = await load(revision.current, controller.signal);
        if (disposed || start !== generation.current) return;
        if (result.data) {
          setData(result.data);
          revision.current = result.revision;
        }
        setLoadError(null);
      } catch (error) {
        if (!disposed && start === generation.current) setLoadError(error.message);
      } finally {
        busy = false;
      }
    }
    const resume = () => refresh();
    refresh(true);
    const timer = setInterval(resume, 3000);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('focus', resume);
    window.addEventListener('online', resume);
    return () => {
      disposed = true;
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('focus', resume);
      window.removeEventListener('online', resume);
    };
  }, [attempt, paused]);

  async function write(action) {
    // A GET that began before a write must never replace its response.
    generation.current++;
    writes.current++;
    try { return await action(); }
    finally { writes.current--; }
  }
  return { loadedData, setData, loadError, write, retry: () => setAttempt(n => n + 1) };
}
