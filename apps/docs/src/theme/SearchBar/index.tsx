import { useEffect, useMemo, useRef, useState } from 'react';
import searchIndex from '../../../.generated/search-index.json';

interface SearchEntry {
  id: string;
  path: string;
  section: string;
  title: string;
  content: string;
}

interface SearchIndex {
  entries: SearchEntry[];
}

const entries = (searchIndex as SearchIndex).entries;

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(() => searchEntries(query), [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div className="maya-search" ref={wrapperRef}>
      <label className="maya-search-input">
        <span className="sr-only">Search docs</span>
        <input
          aria-autocomplete="list"
          aria-controls="maya-search-results"
          aria-expanded={open}
          aria-label="Search docs"
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false);
              return;
            }

            if (!results.length) return;

            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActiveIndex((index) => Math.min(results.length - 1, index + 1));
              return;
            }

            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActiveIndex((index) => Math.max(0, index - 1));
              return;
            }

            if (event.key === 'Enter') {
              event.preventDefault();
              window.location.assign(results[activeIndex]?.path ?? results[0].path);
            }
          }}
          placeholder="Search"
          ref={inputRef}
          role="combobox"
          type="search"
          value={query}
        />
        <kbd>Ctrl K</kbd>
      </label>
      {open ? (
        <div className="maya-search-popover" id="maya-search-results" role="listbox">
          {results.length ? (
            results.map((result, index) => (
              <a
                aria-selected={activeIndex === index}
                className="maya-search-result"
                href={result.path}
                key={result.id}
                onMouseEnter={() => setActiveIndex(index)}
                role="option"
              >
                <span>{result.title}</span>
                <small>{result.section}</small>
              </a>
            ))
          ) : (
            <div className="maya-search-empty" role="status">
              {query.trim() ? 'No matching docs.' : 'Type to search local docs.'}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function searchEntries(query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return entries.slice(0, 7);

  return entries
    .map((entry) => {
      const haystack = `${entry.title} ${entry.section} ${entry.content}`.toLowerCase();
      const title = entry.title.toLowerCase();
      const score = terms.reduce((total, term) => {
        if (title.includes(term)) return total + 8;
        if (haystack.includes(term)) return total + 2;
        return total - 20;
      }, 0);

      return { entry, score };
    })
    .filter((result) => result.score > 0)
    .sort((left, right) => right.score - left.score || left.entry.title.localeCompare(right.entry.title))
    .slice(0, 8)
    .map((result) => result.entry);
}
