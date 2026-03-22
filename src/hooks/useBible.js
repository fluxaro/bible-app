import { useState, useCallback, useRef } from "react";
import { bookSlug } from "../data/books";

const BASE = "https://cdn.jsdelivr.net/gh/jsubroto/bible-api/versions/kjv/books";

// Global persistent cache — survives re-renders
const cache = {};

// Normalise whatever shape the API returns into [{verse, text}]
function normalise(data) {
  if (Array.isArray(data)) return data;
  if (data?.verses) return data.verses;
  if (data?.data) return data.data;
  return [];
}

// Bare fetch into cache — used for silent prefetch
export async function prefetch(bookName, chapter) {
  const key = `${bookName}-${chapter}`;
  if (cache[key]) return cache[key];
  try {
    const res = await fetch(
      `${BASE}/${bookSlug(bookName)}/chapters/${chapter}.json`
    );
    if (!res.ok) return [];
    const data = await res.json();
    cache[key] = normalise(data);
    return cache[key];
  } catch {
    return [];
  }
}

export function useBible() {
  const [verses, setVerses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const fetchChapter = useCallback(async (bookName, chapter) => {
    const key = `${bookName}-${chapter}`;

    // Already cached — instant, no loading state shown
    if (cache[key]) {
      setVerses(cache[key]);
      setError(null);
      return cache[key];
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${BASE}/${bookSlug(bookName)}/chapters/${chapter}.json`,
        { signal: controller.signal }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const result = normalise(data);
      cache[key] = result;
      setVerses(result);
      return result;
    } catch (e) {
      if (e.name !== "AbortError") setError(e.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  return { verses, loading, error, fetchChapter };
}
