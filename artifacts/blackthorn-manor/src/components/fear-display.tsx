import { useId } from 'react';
import './fear-display.css';

const TILT = [-6, 4, -2, 7, -4, 3, -7, 2, 5, -3];
const BLINK = [0.4, 2.1, 3.7, 1.2, 4.6, 2.8, 0.9, 3.3, 5.2, 1.7];

export function FearDisplay({ fear, className = '' }: { fear: number; className?: string }) {
  const gradientId = useId();
  const level = Math.max(0, Math.min(10, Math.round(fear)));
  return (
    <div className={`fd-root fd-level-${level} ${className}`} role="img" aria-label={`Fear ${level} of 10`} data-testid="fear-display">
      <div className="fd-head"><span>FEAR</span><b>{level} / 10</b></div>
      <div className="fd-grid" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => {
          const eye = i < level;
          return (
            <span key={i} className={`fd-cell ${eye ? 'fd-eye-cell' : 'fd-flame-cell'}`} style={{ '--tilt': `${TILT[i]}deg`, '--blink': `${BLINK[i]}s` } as React.CSSProperties}>
              {eye ? (
                <svg viewBox="0 0 32 20" className="fd-eye">
                  <path className="fd-sclera" d="M1 10 Q16 -3 31 10 Q16 23 1 10Z" />
                  <circle className="fd-iris" cx="16" cy="10" r="6.4" />
                  <ellipse className="fd-pupil" cx="16" cy="10" rx="1.3" ry="5.6" />
                  <circle cx="18.4" cy="7.4" r="1" fill="#f3e6c4" opacity=".7" />
                  <path className="fd-lid" d="M1 10 Q16 -3 31 10 Q16 -3 1 10Z" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 26" className="fd-flame">
                  <path d="M8 1 C11 7 14 10 13 16 C12.4 21 10 24 8 24 C5 24 3 21 3 17 C3 12 6 10 8 1Z" fill={`url(#${gradientId}-${i})`} />
                  <ellipse cx="8" cy="18" rx="2" ry="3.4" fill="#fff1c2" opacity=".85" />
                  <defs><linearGradient id={`${gradientId}-${i}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#e3a14f" /><stop offset="1" stopColor="#a7472b" /></linearGradient></defs>
                </svg>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
