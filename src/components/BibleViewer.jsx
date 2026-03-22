import { useState, useEffect, useRef, useCallback } from "react";
import { useBible, prefetch } from "../hooks/useBible";
import { BOOKS } from "../data/books";
import BookSelector from "./BookSelector";
import SearchPanel from "./SearchPanel";

// Fixed number of verses per page side — pages NEVER resize
const PER_SIDE = 22;

export default function BibleViewer() {
  const [book, setBook]       = useState("Genesis");
  const [chapter, setChapter] = useState(1);
  const [spread, setSpread]   = useState(0); // which spread within chapter
  const [highlight, setHighlight] = useState(null);
  const [transitioning, setTransitioning] = useState(false);
  const [transDir, setTransDir] = useState("next"); // "next" | "prev"
  const [darkMode, setDarkMode] = useState(false);
  const [showSelector, setShowSelector] = useState(false);
  const [showSearch, setShowSearch]     = useState(false);
  const [bookmarks, setBookmarks] = useState(() => {
    try { return JSON.parse(localStorage.getItem("bm") || "{}"); }
    catch { return {}; }
  });

  const { verses, loading, error, fetchChapter } = useBible();
  const prefetchedRef = useRef(new Set());

  // Load chapter
  useEffect(() => {
    fetchChapter(book, chapter);
    setSpread(0);
    setHighlight(null);
  }, [book, chapter]);

  // After load, silently prefetch prev + next chapters
  useEffect(() => {
    if (loading || !verses.length) return;
    const bookData = BOOKS.find(b => b.name === book);
    const jobs = [];
    if (chapter > 1) jobs.push([book, chapter - 1]);
    if (chapter < bookData.chapters) jobs.push([book, chapter + 1]);
    jobs.forEach(([b, c]) => {
      const k = `${b}-${c}`;
      if (!prefetchedRef.current.has(k)) {
        prefetchedRef.current.add(k);
        prefetch(b, c);
      }
    });
  }, [loading, verses, book, chapter]);

  // On mobile all verses go to one scrollable page — no split, no null padding
  const isMobile = typeof window !== "undefined" && window.innerWidth <= 800;

  const totalSpreads = isMobile ? 1 : Math.max(1, Math.ceil(verses.length / (PER_SIDE * 2)));
  const base = isMobile ? 0 : spread * PER_SIDE * 2;
  const rawLeft  = isMobile ? verses : verses.slice(base, base + PER_SIDE);
  const rawRight = isMobile ? []     : verses.slice(base + PER_SIDE, base + PER_SIDE * 2);
  const leftVerses  = isMobile ? rawLeft  : [...rawLeft,  ...Array(PER_SIDE - rawLeft.length).fill(null)];
  const rightVerses = isMobile ? []       : [...rawRight, ...Array(PER_SIDE - rawRight.length).fill(null)];

  const bookData = BOOKS.find(b => b.name === book);
  const bookIdx  = BOOKS.findIndex(b => b.name === book);
  const canNext  = spread < totalSpreads - 1 || chapter < bookData.chapters || bookIdx < BOOKS.length - 1;
  const canPrev  = spread > 0 || chapter > 1 || bookIdx > 0;

  // Navigate with pre-cache guarantee — data is always ready before render
  const navigate = useCallback(async (dir, action) => {
    if (transitioning) return;
    setTransDir(dir);
    setTransitioning(true);
    await action(); // may be async (prefetch)
    // tiny delay so CSS transition plays
    setTimeout(() => setTransitioning(false), 280);
  }, [transitioning]);

  async function goNext() {
    if (spread < totalSpreads - 1) {
      navigate("next", () => setSpread(s => s + 1));
    } else if (chapter < bookData.chapters) {
      const nextCh = chapter + 1;
      await prefetch(book, nextCh);
      navigate("next", () => setChapter(nextCh));
    } else if (bookIdx < BOOKS.length - 1) {
      const nextBook = BOOKS[bookIdx + 1];
      await prefetch(nextBook.name, 1);
      navigate("next", () => { setBook(nextBook.name); setChapter(1); });
    }
  }

  async function goPrev() {
    if (spread > 0) {
      navigate("prev", () => setSpread(s => s - 1));
    } else if (chapter > 1) {
      const prevCh = chapter - 1;
      await prefetch(book, prevCh);
      navigate("prev", () => setChapter(prevCh));
    } else if (bookIdx > 0) {
      const prevBook = BOOKS[bookIdx - 1];
      await prefetch(prevBook.name, prevBook.chapters);
      navigate("prev", () => { setBook(prevBook.name); setChapter(prevBook.chapters); });
    }
  }

  async function handleSelect(newBook, newChapter) {
    await prefetch(newBook, newChapter);
    navigate("next", () => { setBook(newBook); setChapter(newChapter); });
  }

  async function handleJump(newBook, newChapter, verse) {
    await prefetch(newBook, newChapter);
    navigate("next", () => { setBook(newBook); setChapter(newChapter); setHighlight(verse); });
  }

  function toggleBookmark(verse) {
    const key = `${book}-${chapter}`;
    setBookmarks(prev => {
      const next = { ...prev, [key]: prev[key] ? [...prev[key]] : [] };
      next[key] = next[key].includes(verse)
        ? next[key].filter(v => v !== verse)
        : [...next[key], verse];
      localStorage.setItem("bm", JSON.stringify(next));
      return next;
    });
    setHighlight(verse);
  }

  const bm = bookmarks[`${book}-${chapter}`] ?? [];

  const spreadClass = transitioning
    ? `spread-enter-${transDir}`
    : "spread-visible";

  return (
    <div className={`ba ${darkMode ? "dark" : ""}`}>
      <div className="wood-bg" />

      {/* ── Toolbar ── */}
      <header className="toolbar">
        <div className="tb-left">
          <button className="tb-btn" onClick={() => setShowSearch(true)}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            Search
          </button>
        </div>

        <button className="tb-title" onClick={() => setShowSelector(true)}>
          <span className="tb-book">{book}</span>
          <span className="tb-dot">·</span>
          <span className="tb-ch">Chapter {chapter}</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </button>

        <div className="tb-right">
          <button className="tb-btn" onClick={() => setDarkMode(d => !d)}>
            {darkMode ? "☀️" : "🌙"}
          </button>
        </div>
      </header>

      {/* ── Book stage ── */}
      <main className="stage">

        {/* Full-page loading screen — shown only on very first load */}
        {loading && (
          <div className="full-loader">
            <div className="loader-cross">✝</div>
            <p className="loader-text">Opening Scripture…</p>
          </div>
        )}

        {!loading && error && (
          <div className="full-loader">
            <p style={{color:"#e07070", fontFamily:"serif"}}>Could not load chapter. Check your connection.</p>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Nav arrows outside the book */}
            <button className="nav nav-l" onClick={goPrev} disabled={!canPrev || transitioning}>‹</button>
            <button className="nav nav-r" onClick={goNext} disabled={!canNext || transitioning}>›</button>

            {/* The open book */}
            <div className={`book ${spreadClass}`}>

              {/* Stack of pages on left (visual depth) */}
              <div className="page-stack stack-l" />

              {/* Left page */}
              <div className="page page-l">
                {/* Top page curl shadow */}
                <div className="curl curl-l" />
                <div className="page-content">
                  <div className="ch-header">
                    <span className="ch-book">{book}</span>
                    <span className="ch-num">Chapter {chapter}</span>
                    <div className="ch-rule" />
                  </div>
                  <div className="verses">
                    {leftVerses.map((v, i) =>
                      v ? (
                        <span
                          key={v.verse}
                          className={`v ${highlight === v.verse ? "v-hl" : ""} ${bm.includes(v.verse) ? "v-bm" : ""}`}
                          onClick={() => toggleBookmark(v.verse)}
                        >
                          <sup className="vn">{v.verse}</sup>{v.text}{" "}
                        </span>
                      ) : (
                        <span key={`pad-l-${i}`} className="v-pad" />
                      )
                    )}
                  </div>
                </div>
                <div className="page-footer-line">
                  <span>{book.toUpperCase()}</span>
                  <span>{chapter}</span>
                </div>
                {/* Spine shadow on right edge of left page */}
                <div className="spine-shadow-l" />
              </div>

              {/* Spine — hidden on mobile */}
              {!isMobile && <div className="spine"><div className="spine-glint" /></div>}

              {/* Right page — desktop only */}
              {!isMobile && <div className="page page-r">
                <div className="curl curl-r" />
                <div className="page-content">
                  <div className="verses">
                    {rightVerses.map((v, i) =>
                      v ? (
                        <span
                          key={v.verse}
                          className={`v ${highlight === v.verse ? "v-hl" : ""} ${bm.includes(v.verse) ? "v-bm" : ""}`}
                          onClick={() => toggleBookmark(v.verse)}
                        >
                          <sup className="vn">{v.verse}</sup>{v.text}{" "}
                        </span>
                      ) : (
                        <span key={`pad-r-${i}`} className="v-pad" />
                      )
                    )}
                  </div>
                </div>
                <div className="page-footer-line">
                  <span>{chapter}</span>
                  <span>{book.toUpperCase()}</span>
                </div>
                <div className="spine-shadow-r" />
              </div>}

              {/* Stack of pages on right */}
              <div className="page-stack stack-r" />
            </div>

            {/* Spread dots */}
            {totalSpreads > 1 && (
              <div className="dots">
                {Array.from({ length: totalSpreads }, (_, i) => (
                  <button
                    key={i}
                    className={`dot ${i === spread ? "dot-on" : ""}`}
                    onClick={() => navigate(i > spread ? "next" : "prev", () => setSpread(i))}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {showSelector && (
        <BookSelector book={book} chapter={chapter} onSelect={handleSelect} onClose={() => setShowSelector(false)} />
      )}
      {showSearch && (
        <SearchPanel onJump={handleJump} onClose={() => setShowSearch(false)} />
      )}
    </div>
  );
}
