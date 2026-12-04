"use client";
import { useState, useMemo, useRef, useEffect } from "react";

export interface EventSelectItem {
  id: string;
  title: string;
  city?: string | null;
  venue?: string | null;
  badgeText?: string | null;
}

interface EventSearchSelectProps {
  events: EventSelectItem[];
  selectedEventId: string;
  onSelect: (eventId: string) => void;
  label?: string;
  placeholder?: string;
  allLabel?: string;
}

export default function EventSearchSelect({
  events,
  selectedEventId,
  onSelect,
  label = "Select Event:",
  placeholder,
  allLabel,
}: EventSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  // Close dropdown on outside click
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        Boolean(e.city && e.city.toLowerCase().includes(q)) ||
        Boolean(e.venue && e.venue.toLowerCase().includes(q))
    );
  }, [events, query]);

  const allText = allLabel || `All Events (${events.length})`;
  const options = useMemo(() => {
    const showAll =
      !query.trim() || "all events".includes(query.trim().toLowerCase());
    const list: Array<{ id: string; title: string; meta?: string; badgeText?: string | null }> = [];
    if (showAll) {
      list.push({ id: "ALL", title: allText });
    }
    for (const e of filteredEvents) {
      const meta = [e.venue, e.city].filter(Boolean).join(", ");
      list.push({
        id: e.id,
        title: e.title,
        meta,
        badgeText: e.badgeText,
      });
    }
    return list;
  }, [allText, filteredEvents, query]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [query, open]);

  const displayValue = open
    ? query
    : selectedEvent
    ? `${selectedEvent.title}${selectedEvent.city ? ` (${selectedEvent.city})` : ""}`
    : "";

  const effectivePlaceholder =
    placeholder ||
    (selectedEvent && open
      ? `Current: ${selectedEvent.title} — type to search another event...`
      : `${allText} — Type event name or city to select...`);

  const choose = (id: string) => {
    onSelect(id);
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((i) => Math.min(options.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = options[highlightIndex];
      if (item) choose(item.id);
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
      inputRef.current?.blur();
    }
  };

  return (
    <div className="event-combobox-bar" ref={containerRef}>
      <div className="capsule-filter-label">
        <span className="ms">event</span> {label}
      </div>

      <div className="event-combobox-wrap">
        <span className="ms event-combobox-search-icon">search</span>
        <input
          ref={inputRef}
          type="text"
          className="event-combobox-input"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          placeholder={effectivePlaceholder}
          value={displayValue}
          onFocus={() => {
            setOpen(true);
            setQuery("");
          }}
          onClick={() => {
            if (!open) {
              setOpen(true);
              setQuery("");
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
        />

        {(selectedEventId !== "ALL" || query) && (
          <button
            type="button"
            className="event-combobox-clear"
            title="Show All Events"
            aria-label="Clear selected event"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onSelect("ALL");
              setQuery("");
              setOpen(false);
            }}
          >
            <span className="ms" style={{ fontSize: "16px" }}>close</span>
          </button>
        )}

        <button
          type="button"
          className="event-combobox-toggle"
          title={open ? "Close event list" : "Open event list"}
          aria-label="Toggle event list"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (open) {
              setOpen(false);
              setQuery("");
            } else {
              setOpen(true);
              setQuery("");
              inputRef.current?.focus();
            }
          }}
        >
          <span className="ms" style={{ fontSize: "20px" }}>
            {open ? "expand_less" : "expand_more"}
          </span>
        </button>

        {open && (
          <div className="event-combobox-dropdown" role="listbox">
            {options.length === 0 ? (
              <div className="event-combobox-empty">
                No events found for &ldquo;{query}&rdquo;
              </div>
            ) : (
              options.map((opt, idx) => {
                const isSelected = opt.id === selectedEventId;
                const isHighlighted = idx === highlightIndex;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`event-combobox-option ${isSelected ? "selected" : ""} ${
                      isHighlighted ? "highlighted" : ""
                    }`}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setHighlightIndex(idx)}
                    onClick={() => choose(opt.id)}
                  >
                    <div className="event-combobox-option-main">
                      <b>{opt.title}</b>
                      {opt.meta && <span>{opt.meta}</span>}
                    </div>
                    <div className="event-combobox-option-right">
                      {opt.badgeText && (
                        <span className="event-combobox-badge">{opt.badgeText}</span>
                      )}
                      {isSelected && (
                        <span className="ms" style={{ fontSize: "18px", color: "#111" }}>
                          check
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
