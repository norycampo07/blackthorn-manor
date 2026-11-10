import "./original-manor-completion.css";

export type OriginalManorCompletionStage = "chapter" | "score" | "leaderboard";

export type OriginalManorCompletionStats = {
  playerName: string;
  score: number;
  areasExplored: number;
  fragmentsRecovered: number;
  fearRemaining: number;
  monstersDefeated: number;
};

export type OriginalManorLeaderboardEntry = {
  username?: string;
  ending?: string;
  score?: number;
  time?: string;
};

type OriginalManorCompletionProps = {
  stage: OriginalManorCompletionStage;
  stats: OriginalManorCompletionStats;
  leaderboard: OriginalManorLeaderboardEntry[];
  onAdvance: () => void;
  onReturn: () => void;
};

const number = (value: number | undefined) =>
  typeof value === "number" && Number.isFinite(value) ? value.toLocaleString() : "—";

export function OriginalManorCompletion({
  stage,
  stats,
  leaderboard,
  onAdvance,
  onReturn,
}: OriginalManorCompletionProps) {
  return (
    <main className={`manor-completion manor-completion-${stage}`} role="dialog" aria-modal="true" data-testid="screen-chapter-completion">
      <div className="mc-atmosphere" aria-hidden="true" />
      <div className="mc-card">
        <header className="mc-header" data-testid="content-completion-heading">
          <span className="mc-overline">BLACKTHORN MANOR</span>
          <span className="mc-rule" aria-hidden="true"><i /></span>
          {stage === "chapter" && (
            <>
              <span className="mc-chapter-mark">CHAPTER ENDS HERE</span>
              <h1>Barricaded Hall</h1>
            </>
          )}
          {stage === "score" && (
            <>
              <span className="mc-chapter-mark">THIS CHAPTER</span>
              <h1>Chapter account</h1>
            </>
          )}
          {stage === "leaderboard" && (
            <>
              <span className="mc-chapter-mark">MANOR LEDGER</span>
              <h1>Recorded names</h1>
            </>
          )}
          <span className="mc-rule mc-rule-bottom" aria-hidden="true"><i /></span>
        </header>

        {stage === "chapter" && (
          <section className="mc-barricade" aria-label="Barricaded Hall chapter note" data-testid="content-barricaded-hall">
            <div className="mc-note">
              <span className="mc-note-label">POSTED NOTE</span>
              <p>Keep Closed for the safety of all.</p>
            </div>
            <p className="mc-chapter-close">The current chapter ends here.</p>
          </section>
        )}

        {stage === "score" && (
          <section className="mc-account" aria-label="Current chapter statistics" data-testid="content-chapter-statistics">
            <div className="mc-player">
              <span className="mc-note-label">PLAYER</span>
              <strong data-testid="text-chapter-player">{stats.playerName || "—"}</strong>
            </div>
            <dl className="mc-stat-list">
              <div className="mc-stat mc-stat-score">
                <dt>Chapter score</dt>
                <dd data-testid="text-chapter-score">{number(stats.score)}</dd>
              </div>
              <div className="mc-stat">
                <dt>Areas explored</dt>
                <dd data-testid="text-chapter-areas">{number(stats.areasExplored)}</dd>
              </div>
              <div className="mc-stat">
                <dt>Fragments recovered</dt>
                <dd data-testid="text-chapter-fragments">{number(stats.fragmentsRecovered)}</dd>
              </div>
              <div className="mc-stat">
                <dt>Fear remaining</dt>
                <dd data-testid="text-chapter-fear">{number(stats.fearRemaining)}</dd>
              </div>
              <div className="mc-stat">
                <dt>Monsters defeated</dt>
                <dd data-testid="text-chapter-monsters">{number(stats.monstersDefeated)}</dd>
              </div>
            </dl>
          </section>
        )}

        {stage === "leaderboard" && (
          <section className="mc-ledger" aria-label="Supplied leaderboard records" data-testid="content-chapter-leaderboard">
            {leaderboard.length > 0 ? (
              <div className="mc-ledger-table" role="table" aria-label="Leaderboard records">
                <div className="mc-ledger-head" role="row">
                  <span role="columnheader">No.</span>
                  <span role="columnheader">Name</span>
                  <span role="columnheader">Record</span>
                  <span role="columnheader">Time</span>
                </div>
                {leaderboard.map((entry, index) => (
                  <div className="mc-ledger-row" role="row" key={`${entry.username ?? "record"}-${entry.time ?? index}-${index}`} data-testid={`row-leaderboard-record-${index + 1}`}>
                    <span className="mc-rank" role="cell">{String(index + 1).padStart(2, "0")}</span>
                    <span className="mc-ledger-name" role="cell" data-testid={`text-leaderboard-name-${index + 1}`}>{entry.username || "—"}</span>
                    <span className="mc-ledger-ending" role="cell">{entry.ending || "—"}{entry.score !== undefined ? ` · ${number(entry.score)}` : ""}</span>
                    <span className="mc-ledger-time" role="cell">{entry.time || "—"}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mc-no-records" data-testid="text-no-leaderboard-records">No completed histories have been recorded yet.</p>
            )}
          </section>
        )}

        <footer className="mc-footer">
          {stage === "chapter" && (
            <button type="button" className="mc-action" onClick={onAdvance} data-testid="button-advance-chapter-completion">
              View chapter account <span aria-hidden="true">→</span>
            </button>
          )}
          {stage === "score" && (
            <button type="button" className="mc-action" onClick={onAdvance} data-testid="button-view-leaderboard">
              View manor ledger <span aria-hidden="true">→</span>
            </button>
          )}
          {stage === "leaderboard" && (
            <button type="button" className="mc-action" onClick={onReturn} data-testid="button-return-to-manor">
              Return to the Manor <span aria-hidden="true">→</span>
            </button>
          )}
        </footer>
      </div>
    </main>
  );
}

export default OriginalManorCompletion;
