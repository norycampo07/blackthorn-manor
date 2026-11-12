import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import './memoranda.css';

type Memorandum = { id: string; title: string; subtitle?: string; text: string };
type GroupStage = 'initial' | 'entries-collapsed' | 'closed' | 'reopened';

/** Presentation only: accepted fragments and examined notes keep their existing sources. */
export function Memoranda({ fragments, notes, unreadEntryIds = [], onReadEntries, linkedEntryIds = [], navigationToken = 0 }: {
  fragments: Memorandum[];
  notes: Memorandum[];
  unreadEntryIds?: string[];
  onReadEntries?: (ids: string[]) => void;
  linkedEntryIds?: string[];
  navigationToken?: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const linkedKey = linkedEntryIds.join('|');
  useEffect(() => {
    if (!linkedKey) return;
    const frame = requestAnimationFrame(() => {
      const first = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[data-entry-id]') ?? [])
        .find(node => linkedEntryIds.includes(node.dataset.entryId ?? ''));
      first?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [linkedKey, navigationToken]);
  return <div className="panel-items memoranda" ref={rootRef}>
    <MemorandaSection title="Family Fragments" entries={fragments} unreadEntryIds={unreadEntryIds} onReadEntries={onReadEntries} testId="journal-family-fragments" fragment linkedEntryIds={linkedEntryIds} navigationToken={navigationToken} />
    <MemorandaSection title="Investigation Notes" entries={notes} unreadEntryIds={unreadEntryIds} onReadEntries={onReadEntries} testId="journal-notes" linkedEntryIds={linkedEntryIds} navigationToken={navigationToken} />
  </div>;
}

function MemorandaSection({ title, entries, unreadEntryIds, onReadEntries, testId, fragment = false, linkedEntryIds, navigationToken }: {
  title: string; entries: Memorandum[]; unreadEntryIds: string[]; onReadEntries?: (ids: string[]) => void; testId: string; fragment?: boolean;
  linkedEntryIds: string[]; navigationToken: number;
}) {
  const entryIds = useMemo(() => entries.map(entry => entry.id), [entries]);
  const unread = useMemo(() => new Set(unreadEntryIds.filter(id => entryIds.includes(id))), [entryIds, unreadEntryIds]);
  const unreadKey = [...unread].join('|');
  const entryKey = entryIds.join('|');
  const [sectionOpen, setSectionOpen] = useState(true);
  const [sectionStage, setSectionStage] = useState<GroupStage>('initial');
  // Expansion is local to this mounted drawer visit; read-state changes only remove the NEW marker.
  const [expandedEntries, setExpandedEntries] = useState<Set<string>>(() => new Set([...unread, ...linkedEntryIds.filter(id => entryIds.includes(id))]));
  const onReadRef = useRef(onReadEntries);
  const entryNodes = useRef(new Map<string, HTMLElement>());
  const entriesContainer = useRef<HTMLDivElement>(null);
  onReadRef.current = onReadEntries;
  const linkedKey = linkedEntryIds.join('|');
  useEffect(() => {
    const linked = linkedEntryIds.filter(id => entryIds.includes(id));
    if (!linked.length) return;
    setSectionOpen(true);
    setSectionStage('initial');
    setExpandedEntries(current => new Set([...current, ...linked]));
  }, [linkedKey, navigationToken, entryKey]);

  useEffect(() => {
    if (!unreadKey) return;
    const newIds = unreadKey.split('|');
    setSectionOpen(true);
    setSectionStage('initial');
    setExpandedEntries(current => new Set([...current, ...newIds]));
  }, [unreadKey, entryKey]);

  const expandedUnreadKey = entryIds.filter(id => unread.has(id) && expandedEntries.has(id)).join('|');
  useEffect(() => {
    if (!expandedUnreadKey) return;
    const viewedIds = expandedUnreadKey.split('|');
    const timers = new Map<string, number>();
    const markViewed = (id: string) => {
      onReadRef.current?.([id]);
      timers.delete(id);
    };
    if (typeof IntersectionObserver === 'undefined') {
      viewedIds.forEach(id => timers.set(id, window.setTimeout(() => markViewed(id), 7000)));
      return () => timers.forEach(window.clearTimeout);
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).dataset.entryId;
        if (!id) continue;
        if (entry.isIntersecting && entry.intersectionRatio >= .15 && !timers.has(id)) {
          timers.set(id, window.setTimeout(() => markViewed(id), 7000));
        } else if ((!entry.isIntersecting || entry.intersectionRatio < .15) && timers.has(id)) {
          window.clearTimeout(timers.get(id));
          timers.delete(id);
        }
      }
    }, { root: entriesContainer.current?.closest('.side-panel') ?? null, threshold: [.15] });
    viewedIds.forEach(id => {
      const node = entryNodes.current.get(id);
      if (node) observer.observe(node);
    });
    return () => {
      observer.disconnect();
      timers.forEach(window.clearTimeout);
    };
  }, [expandedUnreadKey]);

  const toggleGroup = () => {
    const hasExpanded = entryIds.some(id => expandedEntries.has(id));
    if (!sectionOpen) {
      setSectionOpen(true);
      setSectionStage('reopened');
      setExpandedEntries(new Set());
      return;
    }
    if (hasExpanded) {
      const viewedUnreadEntries = [...expandedEntries].filter(id => unread.has(id));
      if (viewedUnreadEntries.length) onReadRef.current?.(viewedUnreadEntries);
      setExpandedEntries(new Set());
      setSectionStage('entries-collapsed');
      return;
    }
    if (sectionStage === 'reopened') {
      setExpandedEntries(new Set(entryIds));
      setSectionStage('initial');
      return;
    }
    setSectionOpen(false);
    setSectionStage('closed');
  };

  const toggleEntry = (id: string) => {
    const wasExpanded = expandedEntries.has(id);
    setExpandedEntries(current => {
      const next = new Set(current);
      if (wasExpanded) next.delete(id);
      else next.add(id);
      return next;
    });
    if (wasExpanded && unread.has(id)) onReadRef.current?.([id]);
  };

  return <section className={`memoranda-section ${sectionOpen ? 'open' : 'closed'}`} data-testid={testId}>
    <button type="button" className="memoranda-section-title" aria-expanded={sectionOpen} aria-controls={`${testId}-entries`} onClick={toggleGroup}>
      <ChevronDown className="memoranda-chevron" aria-hidden="true" />
      <span>{title}</span>
      <span className="memoranda-count">({entries.length})</span>
    </button>
    <div id={`${testId}-entries`} className="memoranda-entries" ref={entriesContainer} hidden={!sectionOpen}>
      {entries.length ? entries.map(entry => {
        const isNew = unread.has(entry.id);
        const isOpen = expandedEntries.has(entry.id);
        return <article key={entry.id} ref={node => {
          if (node) entryNodes.current.set(entry.id, node);
          else entryNodes.current.delete(entry.id);
        }} data-entry-id={entry.id} className={`memoranda-entry ${isNew ? 'memoranda-entry-new' : ''} ${linkedEntryIds.includes(entry.id) ? 'memoranda-entry-linked' : ''}`} data-testid={`${fragment ? 'journal-fragment' : 'journal-entry'}-${entry.id}`}>
          <button type="button" className="memoranda-entry-title" aria-expanded={isOpen} aria-controls={`memoranda-entry-${entry.id}`} onClick={() => toggleEntry(entry.id)}>
            <BookOpen aria-hidden="true" />
            <b>{entry.title}</b>
            {isNew && <small className="new-entry-stamp">NEW</small>}
          </button>
          <div id={`memoranda-entry-${entry.id}`} className="memoranda-entry-content" hidden={!isOpen}>
            {entry.subtitle && <p className="memoranda-subtitle">{entry.subtitle}</p>}
            <p className="journal-text">{entry.text}</p>
          </div>
        </article>;
      }) : <p className="memoranda-empty">{fragment ? 'No fragments preserved yet. Every room has a version of the truth.' : 'No evidence examined yet.'}</p>}
    </div>
  </section>;
}
