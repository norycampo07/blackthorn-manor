import { BookOpen } from 'lucide-react';
import './memoranda.css';

type Memorandum = { id: string; title: string; subtitle?: string; text: string };

/** Presentation only: accepted fragments and examined notes keep their existing sources. */
export function Memoranda({ fragments, notes, unreadEntryIds = [], onReadEntry }: {
  fragments: Memorandum[];
  notes: Memorandum[];
  unreadEntryIds?: string[];
  onReadEntry?: (id: string) => void;
}) {
  return <div className="panel-items memoranda">
    <MemorandaSection title="Family Fragments" entries={fragments} unreadEntryIds={unreadEntryIds} onReadEntry={onReadEntry} testId="journal-family-fragments" fragment />
    <MemorandaSection title="Investigation Notes" entries={notes} unreadEntryIds={unreadEntryIds} onReadEntry={onReadEntry} testId="journal-notes" />
  </div>;
}

function MemorandaSection({ title, entries, unreadEntryIds, onReadEntry, testId, fragment = false }: {
  title: string; entries: Memorandum[]; unreadEntryIds: string[]; onReadEntry?: (id: string) => void; testId: string; fragment?: boolean;
}) {
  return <details className="memoranda-section" open data-testid={testId}>
    <summary><span className="memoranda-chevron" aria-hidden="true" /><span>{title}</span><span className="memoranda-count">({entries.length})</span></summary>
    <div className="memoranda-entries">
      {entries.length ? entries.map(entry => {
        const isNew = unreadEntryIds.includes(entry.id);
        return <details key={entry.id} className={`memoranda-entry ${isNew ? 'memoranda-entry-new' : ''}`} data-testid={`${fragment ? 'journal-fragment' : 'journal-entry'}-${entry.id}`} onToggle={event => {
          if (event.currentTarget.open && isNew) onReadEntry?.(entry.id);
        }}>
          <summary><BookOpen aria-hidden="true" /><b>{entry.title}</b>{isNew && <small className="new-entry-stamp">NEW</small>}</summary>
          <div className="memoranda-entry-content">{entry.subtitle && <p className="memoranda-subtitle">{entry.subtitle}</p>}<p className="journal-text">{entry.text}</p></div>
        </details>;
      }) : <p className="memoranda-empty">{fragment ? 'No fragments preserved yet. Every room has a version of the truth.' : 'No evidence examined yet.'}</p>}
    </div>
  </details>;
}
