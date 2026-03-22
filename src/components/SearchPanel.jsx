import { useState, useRef } from "react";
import { BOOKS, bookSlug } from "../data/books";

// Simple in-memory search cache
const searchCache = {};

export default function SearchPanel({ onJump, onClose }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const abortRef = useRef(null);

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setResults([]);

    const q = query.toLowerCase();
    const hits = [];

    // Search first 5 books for demo speed; full search would be slow over network
    // We search cached chapters first, then fetch a sample
    for (const b of BOOKS.slice(0, 66)) {
      const maxCh = Math.min(b.chapters, 3); // limit to first 3 chapters per book for speed
      for (let ch = 1; ch <= maxCh; ch++) {
        const key = `${b.name}-${ch}`;
        if (!searchCache[key]) {
          try {
            const slug = bookSlug(b.name);
            const res = await fetch(
              `https://cdn.jsdelivr.net/gh/jsubroto/bible-api/versions/kjv/books/${slug}/chapters/${ch}.json`
            );
            if (!res.ok) continue;
            searchCache[key] = await res.json();
          } catch {
            continue;
          }
        }
        const verses = Array.isArray(searchCache[key])
          ? searchCache[key]
          : searchCache[key]?.verses ?? [];

        for (const v of verses) {
          if (v.text?.toLowerCase().includes(q)) {
            hits.push({ book: b.name, chapter: ch, verse: v.verse, text: v.text });
            if (hits.length >= 30) break;
          }
        }
        if (hits.length >= 30) break;
      }
      if (hits.length >= 30) break;
    }

    setResults(hits);
    setSearching(false);
  }

  return (
    <div className="book-selector-overlay" onClick={onClose}>
      <div className="book-selector-modal search-modal" onClick={(e) => e.stopPropagation()}>
        <div className="book-selector-header">
          <h2>Search the Bible</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSearch} className="search-form">
          <input
            className="book-search-input"
            placeholder="Search words or phrases…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <button type="submit" className="search-submit-btn" disabled={searching}>
            {searching ? "Searching…" : "Search"}
          </button>
        </form>

        <div className="search-results">
          {results.length === 0 && !searching && query && (
            <p className="no-results">No results found.</p>
          )}
          {results.map((r, i) => (
            <button
              key={i}
              className="search-result-item"
              onClick={() => { onJump(r.book, r.chapter, r.verse); onClose(); }}
            >
              <span className="result-ref">{r.book} {r.chapter}:{r.verse}</span>
              <span className="result-text">{r.text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
