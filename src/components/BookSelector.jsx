import { useState } from "react";
import { BOOKS } from "../data/books";

export default function BookSelector({ book, chapter, onSelect, onClose }) {
  const [search, setSearch] = useState("");
  const [selectedBook, setSelectedBook] = useState(book);

  const filtered = BOOKS.filter((b) =>
    b.name.toLowerCase().includes(search.toLowerCase())
  );

  const currentBook = BOOKS.find((b) => b.name === selectedBook);
  const chapterCount = currentBook?.chapters ?? 1;

  return (
    <div className="book-selector-overlay" onClick={onClose}>
      <div
        className="book-selector-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="book-selector-header">
          <h2>Select Book &amp; Chapter</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <input
          className="book-search-input"
          placeholder="Search books…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />

        <div className="book-selector-body">
          {/* Book list */}
          <div className="book-list">
            {filtered.map((b) => (
              <button
                key={b.name}
                className={`book-item ${selectedBook === b.name ? "active" : ""}`}
                onClick={() => setSelectedBook(b.name)}
              >
                {b.name}
              </button>
            ))}
          </div>

          {/* Chapter grid */}
          <div className="chapter-grid-wrap">
            <p className="chapter-label">{selectedBook}</p>
            <div className="chapter-grid">
              {Array.from({ length: chapterCount }, (_, i) => i + 1).map((ch) => (
                <button
                  key={ch}
                  className={`chapter-btn ${selectedBook === book && ch === chapter ? "active" : ""}`}
                  onClick={() => {
                    onSelect(selectedBook, ch);
                    onClose();
                  }}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
