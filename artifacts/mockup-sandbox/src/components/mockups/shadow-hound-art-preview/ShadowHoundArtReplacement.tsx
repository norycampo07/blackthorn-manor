import { Activity, Eye, Heart } from 'lucide-react';
import './ShadowHoundArtReplacement.css';

const ART = '/__mockup/images/shadow-hound-art-preview-illustration.png';

export function ShadowHoundArtReplacement() {
  return (
    <main className="hound-art-review">
      <header className="hound-art-header">
        <div>
          <p className="hound-art-kicker"><i /> BLACKTHORN MANOR <b>/</b> ART DIRECTION REVIEW</p>
          <h1>The Shadow Hound <span>— West Gallery</span></h1>
        </div>
        <div className="hound-art-status"><span /> REPLACEMENT ART PREVIEW</div>
      </header>

      <section className="hound-art-layout" aria-label="Shadow Hound artwork preview">
        <aside className="hound-art-player">
          <div className="hound-art-rail-label">THE HEIR <i /></div>
          <div className="hound-art-monogram">H</div>
          <p className="hound-art-player-name">A hunted heir</p>
          <p className="hound-art-player-note">The corridor offers no warning.</p>
          <div className="hound-art-player-stat">
            <span><Heart size={12} /> VITALITY</span>
            <i><b /></i>
            <small>ENCOUNTER UI PREVIEW</small>
          </div>
          <div className="hound-art-player-stat">
            <span><Activity size={12} /> PURSUIT</span>
            <i className="hound-art-pursuit"><b /></i>
            <small>THE HOUND IS NEAR</small>
          </div>
          <div className="hound-art-caution"><Eye size={13} /><span>KEEP WATCH<br /><b>IT MOVES FIRST</b></span></div>
        </aside>

        <section className="hound-art-scene" aria-label="Full Shadow Hound gallery illustration">
          <div className="hound-art-scene-top">
            <span>WEST GALLERY <i /> ENCOUNTER SCENE</span>
            <span>ARTWORK · FULL COMPOSITION</span>
          </div>
          <div className="hound-art-image-well">
            <img
              src={ART}
              alt="The Shadow Hound crouches low in the ruined West Gallery, its bright eyes fixed on the viewer."
            />
            <span className="hound-art-image-tag">PROPOSED HOUND ART</span>
          </div>
          <div className="hound-art-scene-caption">
            <i />
            <p>It has already found your scent.</p>
            <i />
          </div>
        </section>

        <aside className="hound-art-notes">
          <div className="hound-art-rail-label">ARTWORK NOTES <i /></div>
          <div className="hound-art-number">01 <span>/ 01</span></div>
          <h2>In the gallery</h2>
          <p className="hound-art-description">A complete encounter scene places the Hound inside the manor instead of isolating it from the room.</p>

          <div className="hound-art-note">
            <span className="hound-art-note-mark">A</span>
            <div><b>Full scene retained</b><small>Room details and creature stay together.</small></div>
          </div>
          <div className="hound-art-note">
            <span className="hound-art-note-mark">B</span>
            <div><b>Contain-fit framing</b><small>No crop across the eyes, claws, or gallery.</small></div>
          </div>
          <div className="hound-art-note">
            <span className="hound-art-note-mark">C</span>
            <div><b>Game integration pending</b><small>This is an isolated art preview only.</small></div>
          </div>

          <div className="hound-art-footer-note">
            <span>VISUAL REVIEW</span>
            <p>Proposed replacement for the existing Shadow Hound scene illustration.</p>
          </div>
        </aside>
      </section>

      <footer className="hound-art-footer">
        <span>SHADOW HOUND <i /> FULL GALLERY ART</span>
        <span>PREVIEW ONLY · GAME ASSET NOT YET REPLACED</span>
      </footer>
    </main>
  );
}
