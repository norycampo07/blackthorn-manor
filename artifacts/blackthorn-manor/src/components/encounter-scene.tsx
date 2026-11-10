import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Undo2 } from 'lucide-react';
import { getMonster, type GameState } from '@/game/engine';
import { artForEncounter } from '@/game/artwork';
import { getEncounterContent } from '@/game/encounters';
import './encounter-scene.css';

type Props = { game: GameState; onBegin: () => void; onLeave: () => void };

export function EncounterScene({ game, onBegin, onLeave }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  const id = game.pendingEncounter?.monsterId;
  useEffect(() => {
    if (!id) return;
    document.body.classList.add('encounter-active');
    dialogRef.current?.querySelector<HTMLElement>('[data-es-focusable]')?.focus({ preventScroll: true });
    return () => document.body.classList.remove('encounter-active');
  }, [id]);
  if (!id) return null;
  const monster = getMonster(id);
  const content = getEncounterContent(id);
  const art = artForEncounter(id);
  const name = monster?.name ?? 'Someone';

  return (
    <div className="es-root" data-testid="encounter-scene">
      <div className="es-scrim" aria-hidden="true" />
      <div className="es-layout">
        <figure className="es-stage" aria-hidden={!art}>
          {art ? <img className="es-art" src={art} alt={name} draggable={false} /> : <div className="es-noart" />}
        </figure>

      <section ref={dialogRef} className="es-copy" role="dialog" aria-modal="true" aria-labelledby="es-name"
        onKeyDown={event => {
          if (event.key !== 'Tab') return;
          const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-es-focusable]'));
          if (!focusable.length) return;
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}>
        <span className="eyebrow">Monster Encounter</span>
        <h1 id="es-name" data-testid="text-encounter-name">{name}</h1>
        <p className="es-desc">{content.description}</p>
        <div className="es-rule" aria-hidden="true" />
        <EncounterNarrative text={content.narrative} />
        <div className="es-actions">
          <button data-es-focusable className="es-begin" onClick={onBegin} data-testid="button-begin-combat">Begin Combat <ArrowRight size={16} /></button>
          <button data-es-focusable className="es-leave" onClick={onLeave} data-testid="button-leave-encounter"><Undo2 size={14} /> Leave</button>
        </div>
      </section>
      </div>
    </div>
  );
}

function EncounterNarrative({ text }: { text: string }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [characterBudget, setCharacterBudget] = useState(190);
  const [pageIndex, setPageIndex] = useState(0);

  useLayoutEffect(() => {
    const element = contentRef.current;
    if (!element) return;
    const updateBudget = () => {
      const width = element.clientWidth;
      const height = Math.max(0, element.clientHeight - 38); // reserve room for the inline continuation control
      const charsPerLine = Math.max(12, Math.floor(width / 7.2));
      const linesPerPage = Math.max(3, Math.floor(height / 22));
      setCharacterBudget(Math.max(64, Math.floor(charsPerLine * linesPerPage * 0.58)));
    };
    updateBudget();
    const observer = new ResizeObserver(updateBudget);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const pages = useMemo(() => paginateNarrative(text, characterBudget), [text, characterBudget]);
  useEffect(() => setPageIndex(current => Math.min(current, pages.length - 1)), [pages.length]);

  return (
    <div ref={contentRef} className="es-narrative" aria-live="polite" aria-atomic="true">
      {(pages[pageIndex] ?? '').split(/\n\n+/).filter(Boolean).map((paragraph, index) => (
        <p key={`${pageIndex}-${index}`}>{paragraph}</p>
      ))}
      {pageIndex < pages.length - 1 && (
        <button className="es-continue" data-es-focusable onClick={() => setPageIndex(index => index + 1)}>
          Continue Reading <ArrowRight size={13} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function paginateNarrative(text: string, characterBudget: number): string[] {
  const paragraphs = text.split(/\n\s*\n/).map(paragraph => paragraph.trim()).filter(Boolean);
  if (!paragraphs.length) return [''];

  const units = paragraphs.flatMap(paragraph => {
    if (paragraph.length <= characterBudget) return [paragraph];
    const sentences = paragraph.split(/(?<=[.!?])\s+/).filter(Boolean);
    const pieces: string[] = [];
    for (const sentence of sentences.length ? sentences : [paragraph]) {
      if (sentence.length <= characterBudget) {
        pieces.push(sentence);
        continue;
      }
      let piece = '';
      for (const word of sentence.split(/\s+/)) {
        const candidate = piece ? `${piece} ${word}` : word;
        if (piece && candidate.length > characterBudget) {
          pieces.push(piece);
          piece = word;
        } else {
          piece = candidate;
        }
      }
      if (piece) pieces.push(piece);
    }
    return pieces;
  });

  const pages: string[] = [];
  let current: string[] = [];
  let length = 0;
  for (const unit of units) {
    const addedLength = unit.length + (current.length ? 2 : 0);
    if (current.length && length + addedLength > characterBudget) {
      pages.push(current.join('\n\n'));
      current = [];
      length = 0;
    }
    current.push(unit);
    length += unit.length + (current.length > 1 ? 2 : 0);
  }
  if (current.length) pages.push(current.join('\n\n'));
  return pages;
}
