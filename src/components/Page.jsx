import { useEffect, useRef } from "react";

/**
 * Page renders one side of the open Bible spread.
 * side: "left" | "right"
 * The left page curves toward the right (spine), right page curves toward the left.
 * Inner shadow + gradient simulate paper depth and page curl near the spine.
 */
export default function Page({ side, verses = [], bookName, chapter, highlightVerse, bookmarks, onVerseClick }) {
  const ref = useRef(null);

  // Scroll highlighted verse into view
  useEffect(() => {
    if (highlightVerse && ref.current) {
      const el = ref.current.querySelector(`[data-verse="${highlightVerse}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightVerse]);

  if (verses.length === 0) {
    return (
      <div className={`bible-page bible-page--${side}`}>
        <div className="page-inner">
          <div className="page-empty">
            <span>✦</span>
          </div>
        </div>
        {side === "left" && <div className="page-spine-shadow-left" />}
        {side === "right" && <div className="page-spine-shadow-right" />}
      </div>
    );
  }

  return (
    <div className={`bible-page bible-page--${side}`} ref={ref}>
      <div className="page-inner">
        {/* Chapter heading only on left page or when left is empty */}
        {side === "left" && (
          <div className="page-chapter-heading">
            <span className="page-book-name">{bookName}</span>
            <span className="page-chapter-num">Chapter {chapter}</span>
          </div>
        )}

        <div className="verses-container">
          {verses.map((v) => {
            const isHighlighted = highlightVerse === v.verse;
            const isBookmarked = bookmarks?.includes(v.verse);
            return (
              <span
                key={v.verse}
                data-verse={v.verse}
                className={`verse ${isHighlighted ? "verse--highlighted" : ""} ${isBookmarked ? "verse--bookmarked" : ""}`}
                onClick={() => onVerseClick?.(v.verse)}
                title="Click to bookmark / highlight"
              >
                <sup className="verse-num">{v.verse}</sup>
                {v.text}{" "}
              </span>
            );
          })}
        </div>

        {/* Page number at bottom */}
        <div className="page-footer">
          <span className="page-footer-ref">{bookName} {chapter}</span>
        </div>
      </div>

      {/* Spine-side shadow/gradient to simulate page curl */}
      {side === "left" && <div className="page-spine-shadow-left" />}
      {side === "right" && <div className="page-spine-shadow-right" />}
    </div>
  );
}
