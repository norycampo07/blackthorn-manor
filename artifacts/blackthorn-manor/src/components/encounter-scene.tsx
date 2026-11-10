import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Undo2 } from 'lucide-react';
import { getMonster, type GameState } from '@/game/engine';
import { artForEncounter } from '@/game/artwork';
import { getEncounterContent } from '@/game/encounters';
import { paginateMeasuredNarrative, type NarrativePage } from './encounter-pagination';
import './encounter-scene.css';

type Props = { game: GameState; onBegin: () => void; onLeave: () => void };

/** Rendered inside the actual room-image container, not a duplicate viewport grid. */
export function EncounterArtwork({ monsterId }: { monsterId: string }) {
  const art = artForEncounter(monsterId);
  return (
    <figure className="es-stage" aria-hidden="true">
      {art && <img className="es-art" src={art} alt="" draggable={false} />}
    </figure>
  );
}

/** Encounter mode replaces the normal right-rail contents. */
export function EncounterScene({ game, onBegin, onLeave }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  const id = game.pendingEncounter?.monsterId;
  useLayoutEffect(() => {
    if (!id) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.body.classList.add('encounter-active');
    dialogRef.current?.querySelector<HTMLElement>('[data-testid="button-begin-combat"]')?.focus({ preventScroll: true });
    return () => document.body.classList.remove('encounter-active');
  }, [id]);
  if (!id) return null;
  const content = getEncounterContent(id);
  const name = getMonster(id)?.name ?? 'Someone';

  return (
    <>
      {createPortal(<div className="es-scrim" aria-hidden="true" />, document.body)}
      <section ref={dialogRef} className="es-copy" role="dialog" aria-modal="true"
        aria-labelledby="es-name" data-testid="encounter-scene"
        onKeyDown={event => {
          if (event.key !== 'Tab') return;
          const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-es-focusable]'));
          const first = controls[0];
          const last = controls.at(-1);
          if (!first || !last) return;
          const current = document.activeElement;
          if (event.shiftKey && (current === first || !controls.includes(current as HTMLElement))) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && (current === last || !controls.includes(current as HTMLElement))) {
            event.preventDefault();
            first.focus();
          }
        }}>
        <header className="es-heading">
          <span className="eyebrow">Monster Encounter</span>
          <h1 id="es-name" data-testid="text-encounter-name">{name}</h1>
          <p className="es-desc">{content.description}</p>
          <div className="es-rule" aria-hidden="true" />
        </header>
        <EncounterNarrative key={id} text={content.narrative} />
        <footer className="es-actions">
          <button data-es-focusable className="es-begin" onClick={onBegin} data-testid="button-begin-combat">
            Begin Combat <ArrowRight size={16} />
          </button>
          <button data-es-focusable className="es-leave" onClick={onLeave} data-testid="button-leave-encounter">
            <Undo2 size={14} /> Leave
          </button>
        </footer>
      </section>
    </>
  );
}

function EncounterNarrative({ text }: { text: string }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const measureTextRef = useRef<HTMLDivElement>(null);
  const measurePagerRef = useRef<HTMLSpanElement>(null);
  const [pages, setPages] = useState<NarrativePage[]>([{ start: 0, end: text.length }]);
  const [readingOffset, setReadingOffset] = useState(0);

  useLayoutEffect(() => {
    let disposed = false;
    let frame = 0;
    const measure = () => {
      const area = areaRef.current;
      const probe = measureRef.current;
      const probeText = measureTextRef.current;
      const probePager = measurePagerRef.current;
      if (disposed || !area || !probe || !probeText || !probePager || area.clientHeight <= 0) return;
      const next = paginateMeasuredNarrative(text, (candidate, hasMore) => {
        probeText.textContent = candidate.trim();
        probePager.style.display = hasMore ? 'flex' : 'none';
        return probe.getBoundingClientRect().height <= area.clientHeight;
      });
      setPages(previous => previous.length === next.length
        && previous.every((page, index) => page.start === next[index].start && page.end === next[index].end)
        ? previous : next);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(schedule);
    if (areaRef.current) observer.observe(areaRef.current);
    document.fonts.ready.then(() => { if (!disposed) schedule(); });
    document.fonts.addEventListener('loadingdone', schedule);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', schedule);
    };
  }, [text]);

  const index = Math.max(0, pages.findIndex(page => readingOffset >= page.start && readingOffset < page.end));
  const page = pages[index];
  const nextPage = pages[index + 1];

  return (
    <div ref={areaRef} className="es-narrative" tabIndex={-1} aria-label="Encounter narrative">
      <div className="es-narrative-page" aria-live="polite" aria-atomic="true">
        <div className="es-narrative-text">{text.slice(page.start, page.end).trim()}</div>
        {nextPage && <button className="es-continue" data-es-focusable data-testid="button-continue-encounter"
          onClick={() => {
            setReadingOffset(nextPage.start);
            areaRef.current?.focus({ preventScroll: true });
          }}>
          Continue Reading <ArrowRight size={13} aria-hidden="true" />
        </button>}
      </div>
      <div ref={measureRef} className="es-narrative-measure" aria-hidden="true" inert>
        <div ref={measureTextRef} className="es-narrative-text" />
        <span ref={measurePagerRef} className="es-continue">Continue Reading <ArrowRight size={13} /></span>
      </div>
    </div>
  );
}
