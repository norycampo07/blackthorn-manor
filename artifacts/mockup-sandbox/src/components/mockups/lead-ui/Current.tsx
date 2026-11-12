import './_group.css';

export function Current() {
  return (
    <main className="lead-ui-root lead-current-preview">
      <div className="whisper-note" aria-live="polite">
        <span>THE HOUSE WHISPERS</span>
        <p>“The house is listening.”</p>
        <span className="whisper-byline">— THE HOUSE</span>
      </div>
    </main>
  );
}
