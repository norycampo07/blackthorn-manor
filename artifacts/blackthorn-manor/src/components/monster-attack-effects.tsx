import { useEffect, useState } from 'react';
import type { BlackthornTransformedAttack, EnemyAttackKind, KindredAttackPresentation } from '@/game/engine';
import { getMonsterAttackSequence, type MonsterAttackEffectPhase } from './monster-attack-sequences';

const WELL_EFFECTS: Partial<Record<Exclude<MonsterAttackEffectPhase, null>, { src: string; alt: string }>> = {
  'well-charge': { src: '/images/well-speaker-whip-splash1.png', alt: '' },
  'well-build': { src: '/images/well-speaker-whip-splash2.png', alt: '' },
  'well-peak': { src: '/images/well-speaker-whip-splash3.png', alt: '' },
  'well-whip-one': { src: '/images/well-speaker-whip-splash4.png', alt: '' },
  'well-whip-two': { src: '/images/well-speaker-whip-splash5.png', alt: '' },
};

const BELL_EFFECTS: Partial<Record<Exclude<MonsterAttackEffectPhase, null>, { src: string; className: string }>> = {
  'bell-impact': { src: '/images/bell-ringer-attack-smash1.png', className: 'impact' },
  'bell-shockwave': { src: '/images/bell-ringer-attack-smash2.png', className: 'shockwave' },
  'bell-aftershock': { src: '/images/bell-ringer-attack-smash3.png', className: 'aftershock' },
};

const HOUND_EFFECTS: Partial<Record<Exclude<MonsterAttackEffectPhase, null>, { src: string; className: string }>> = {
  'hound-main-slash': { src: '/images/shadow-hound-claw1.png', className: 'main' },
  'hound-follow-through': { src: '/images/shadow-hound-claw2.png', className: 'follow' },
  'hound-impact': { src: '/images/shadow-hound-attack-claw3.png', className: 'impact' },
};

const BUTLER_EFFECTS: Partial<Record<Exclude<MonsterAttackEffectPhase, null>, { src: string; className: string }>> = {
  'butler-main-strike': { src: '/images/butler-slash1.png', className: 'main' },
  'butler-follow-through': { src: '/images/butler-slash2.png', className: 'follow-through' },
  'butler-second-follow-through': { src: '/images/butler-precision-discipline-slash3.png', className: 'follow-up' },
  'butler-impact': { src: '/images/butler-precision-discipline-slash4.png', className: 'impact' },
};

const BLACKTHORN_IMAGES = {
  curse1: '/images/blackthorn-curse1.png',
  curse3: '/images/blackthorn-curse3.png',
  curse4: '/images/blackthorn-curse4.png',
  curse5: '/images/blackthorn-curse5.png',
  curse6: '/images/blackthorn-curse6.png',
  eye: '/images/lord-blackthorn-attack-curse2-eye.png',
} as const;

const BLACKTHORN_TRANSFORMED_IMAGES: Record<BlackthornTransformedAttack, {
  descent: string;
  impact: string;
  aftermath: string;
}> = {
  'void-meteor': {
    descent: '/images/blackthorn-magic2.png',
    impact: '/images/blackthorn-magic4.png',
    aftermath: '/images/blackthorn-magic3.png',
  },
  'falling-star': {
    descent: '/images/lord-blackthorn-falling-star-descent.png',
    impact: '/images/lord-blackthorn-falling-star-impact.png',
    aftermath: '/images/lord-blackthorn-falling-star-aftermath.png',
  },
  'solar-rupture': {
    descent: '/images/solar-rupture-descent.png',
    impact: '/images/solar-rupture-impact.png',
    aftermath: '/images/solar-rupture-aftermath.png',
  },
};

type BlackthornSprite = keyof typeof BLACKTHORN_IMAGES;
type BlackthornLayer = { sprite: BlackthornSprite; className: string };

type Props = {
  monsterId: string;
  attackType: EnemyAttackKind;
  enemyPhase?: 'human' | 'demon';
  blackthornTransformedAttack?: BlackthornTransformedAttack;
  kindredAttackPresentation?: KindredAttackPresentation;
  eventId: number;
  onPhaseChange: (phase: MonsterAttackEffectPhase) => void;
};

export function MonsterAttackEffects({ monsterId, attackType, enemyPhase, blackthornTransformedAttack, kindredAttackPresentation, eventId, onPhaseChange }: Props) {
  const [phase, setPhase] = useState<MonsterAttackEffectPhase>(null);
  const sequence = getMonsterAttackSequence(monsterId, attackType, enemyPhase, blackthornTransformedAttack, kindredAttackPresentation);

  useEffect(() => {
    if (!sequence) {
      setPhase(null);
      onPhaseChange(null);
      return;
    }

    const publishPhase = (nextPhase: MonsterAttackEffectPhase) => {
      setPhase(nextPhase);
      onPhaseChange(nextPhase);
    };
    const timers: number[] = [];
    let elapsed = 0;
    publishPhase(sequence[0].phase);

    sequence.forEach((step, index) => {
      elapsed += step.duration;
      const nextPhase = sequence[index + 1]?.phase ?? null;
      timers.push(window.setTimeout(() => publishPhase(nextPhase), elapsed));
    });

    return () => timers.forEach(window.clearTimeout);
  }, [eventId, onPhaseChange, sequence]);

  if (!phase) return null;

  if (phase.startsWith('kindred-')) {
    const rememberedImage = phase === 'kindred-remembered-formation' ? '/images/kindred-remembered-attack1.png'
      : phase === 'kindred-remembered-expansion' ? '/images/kindred-remembered-attack2.png'
        : phase === 'kindred-remembered-manifestation' ? '/images/kindred-remembered-attack3.png'
          : '/images/kindred-remembered-attack4.png';
    const isDual = phase === 'kindred-critical-fear';
    return (
      <div className={`bs-sequence-art-frame bs-sequence-art-frame--kindred is-${kindredAttackPresentation}`} aria-hidden="true">
        <div className={`bs-sequence-art-canvas bs-sequence-art-canvas--kindred bs-sequence-phase-${phase}`}>
          {phase === 'kindred-interred-compression' && <div className="bs-kindred-interred-vignette" />}
          {phase === 'kindred-interred-pressure' && (
            <img className="bs-kindred-interred-art is-pressure" src="/images/kindred-interred-smash4.png" alt="" />
          )}
          {phase === 'kindred-interred-core-strike' && (
            <>
              <div className="bs-kindred-ground-impact" />
              <img className="bs-kindred-interred-art is-core" src="/images/kindred-interred-core-strike.png" alt="" />
            </>
          )}
          {phase === 'kindred-interred-rupture' && (
            <img className="bs-kindred-interred-art is-rupture" src="/images/kindred-interred-smash2.png" alt="" />
          )}
          {phase === 'kindred-interred-grave-burst' && (
            <img className="bs-kindred-interred-art is-burst" src="/images/kindred-interred-smash3.png" alt="" />
          )}
          {phase === 'kindred-interred-impact' && (
            <>
              <img className="bs-kindred-interred-art is-impact" src="/images/kindred-interred-smash4.png" alt="" />
              <div className="bs-kindred-ground-impact is-impact" />
            </>
          )}
          {phase.startsWith('kindred-remembered-') && (
            <div className={`bs-kindred-lantern-origin is-${phase.slice('kindred-remembered-'.length)}`}>
              <i className="bs-kindred-origin-ring" />
              <img src={rememberedImage} alt="" />
              {phase === 'kindred-remembered-release' && <i className="bs-kindred-lantern-flash" />}
            </div>
          )}
          {phase === 'kindred-remembered-pulse' && <div className="bs-kindred-reality-pulse" />}
          {isDual && (
            <>
              <div className="bs-kindred-critical-ground">
                <img src="/images/kindred-interred-smash3.png" alt="" />
                <i />
              </div>
              <div className="bs-kindred-critical-lantern">
                <img src="/images/kindred-remembered-attack4.png" alt="" />
                <i />
              </div>
              <div className="bs-kindred-critical-vignette" />
            </>
          )}
        </div>
      </div>
    );
  }

  if (phase.startsWith('blackthorn-transformed-') && blackthornTransformedAttack) {
    const images = BLACKTHORN_TRANSFORMED_IMAGES[blackthornTransformedAttack];
    return (
      <div
        className={`bs-sequence-art-frame bs-sequence-art-frame--blackthorn-transformed is-${blackthornTransformedAttack}`}
        aria-hidden="true"
      >
        <div className={`bs-sequence-art-canvas bs-sequence-art-canvas--blackthorn-transformed bs-sequence-phase-${phase} is-${phase.slice('blackthorn-transformed-'.length)}`}>
          {phase === 'blackthorn-transformed-preparation' && (
            <>
              <div className="bs-blackthorn-transformed-preparation-dim" />
              <div className="bs-blackthorn-transformed-preparation-vignette" />
            </>
          )}
          <div className="bs-blackthorn-transformed-vfx">
            {phase === 'blackthorn-transformed-warning' && (
              <>
                <span className="bs-blackthorn-transformed-warning-shadow" />
                <span className="bs-blackthorn-transformed-warning-bloom" />
                <span className="bs-blackthorn-transformed-warning-glow" />
                <img className="bs-blackthorn-transformed-warning-glyph" src="/images/blackthorn-magic1.png" alt="" />
              </>
            )}
            {phase === 'blackthorn-transformed-descent' && (
              <>
                <img className="bs-blackthorn-transformed-descent-vfx" src={images.descent} alt="" />
                <div className="bs-blackthorn-transformed-descent-vignette" />
              </>
            )}
            {phase === 'blackthorn-transformed-impact' && (
              <>
                <img className="bs-blackthorn-transformed-impact-vfx" src={images.impact} alt="" />
                <span className="bs-blackthorn-transformed-impact-ring" />
                <span className="bs-blackthorn-transformed-impact-flash" />
              </>
            )}
            {phase === 'blackthorn-transformed-aftermath' && (
              <img className="bs-blackthorn-transformed-aftermath-vfx" src={images.aftermath} alt="" />
            )}
          </div>
        </div>
      </div>
    );
  }

  if (phase.startsWith('blackthorn-')) {
    let layers: BlackthornLayer[] = [];
    switch (phase) {
      case 'blackthorn-target-selection':
        layers = [
          { sprite: 'curse6', className: 'target-core' },
          { sprite: 'curse3', className: 'target-radiance' },
        ];
        break;
      case 'blackthorn-curse-formation':
        layers = [
          { sprite: 'curse6', className: 'target-linger-core' },
          { sprite: 'curse3', className: 'target-linger-radiance' },
          { sprite: 'curse1', className: 'build-core' },
          { sprite: 'curse3', className: 'build-sigil' },
        ];
        break;
      case 'blackthorn-eye-revelation':
        layers = [{ sprite: 'eye', className: 'eye' }];
        break;
      case 'blackthorn-chained-sphere':
        layers = [
          { sprite: 'curse1', className: 'sphere-core' },
          { sprite: 'curse3', className: 'sphere-ring' },
        ];
        break;
      case 'blackthorn-curse-activation':
        layers = [
          { sprite: 'curse4', className: 'activation-ring' },
          { sprite: 'curse5', className: 'activation-burst' },
        ];
        break;
      case 'blackthorn-damage-moment':
        layers = [{ sprite: 'curse6', className: 'damage-sign' }];
        break;
    }

    return (
      <div className={`bs-sequence-art-frame bs-sequence-art-frame--blackthorn ${attackType === 'critical' ? 'is-critical' : ''}`} aria-hidden="true">
        <div className={`bs-sequence-art-canvas bs-sequence-art-canvas--blackthorn bs-sequence-phase-${phase}`}>
          {phase === 'blackthorn-preparation' && (
            <>
              <div className="bs-blackthorn-preparation-vignette" />
              <div className="bs-blackthorn-screen-dim" />
              <div className="bs-blackthorn-edge-dimming" />
              <div className="bs-blackthorn-heartbeat">
                <span className="bs-blackthorn-heartbeat-lub" />
                <span className="bs-blackthorn-heartbeat-dub" />
              </div>
            </>
          )}
          {phase === 'blackthorn-curse-formation' && <div className="bs-blackthorn-formation-vignette" />}
          {phase === 'blackthorn-target-selection' && <div className="bs-blackthorn-sunburst" />}
          {(phase === 'blackthorn-eye-revelation' || phase === 'blackthorn-chained-sphere') && (
            <div className={`bs-blackthorn-edge-burst ${phase === 'blackthorn-chained-sphere' ? 'is-sphere' : ''}`} />
          )}
          {phase === 'blackthorn-eye-revelation' && (
            <>
              <span className="bs-blackthorn-eye-radiate" />
              <span className="bs-blackthorn-eye-shine" />
            </>
          )}
          {layers.map((layer, index) => (
            <img
              key={`${phase}-${layer.className}-${index}`}
              className={`bs-blackthorn-vfx bs-blackthorn-vfx--${layer.className}`}
              src={BLACKTHORN_IMAGES[layer.sprite]}
              alt=""
            />
          ))}
          {phase === 'blackthorn-curse-activation' && (
            <>
              <span className="bs-blackthorn-impact-wave" />
              <span className="bs-blackthorn-center-brighten" />
              <span className="bs-blackthorn-activation-flash" />
            </>
          )}
          {phase === 'blackthorn-damage-moment' && (
            <span className="bs-blackthorn-impact-wave is-damage" />
          )}
        </div>
      </div>
    );
  }

  if (phase.startsWith('keeper-')) {
    const orbActive = phase === 'keeper-charge' || phase === 'keeper-build' || phase === 'keeper-peak';
    const swirlActive = phase === 'keeper-build' || phase === 'keeper-peak';
    return (
      <div className={`bs-sequence-art-frame bs-sequence-art-frame--keeper bs-sequence-phase-${phase}`} aria-hidden="true">
        <div className="bs-sequence-art-canvas bs-sequence-art-canvas--keeper">
          {orbActive && (
            <div className={`bs-keeper-orb bs-keeper-charge ${phase === 'keeper-build' ? 'is-building' : ''} ${phase === 'keeper-peak' ? 'is-peak' : ''}`}>
              <img src="/images/keeper-fire-charge.png" alt="" />
            </div>
          )}
          {swirlActive && (
            <div className={`bs-keeper-orb bs-keeper-swirl ${phase === 'keeper-peak' ? 'is-peak' : ''}`}>
              <img src="/images/keeper-fire-swirl.png" alt="" />
            </div>
          )}
          {phase === 'keeper-release' && (
            <>
              <div className="bs-keeper-orb bs-keeper-burst"><img src="/images/keeper-fire-burst.png" alt="" /></div>
              <span className="bs-keeper-projectile" />
            </>
          )}
        </div>
      </div>
    );
  }

  if (phase.startsWith('bell-')) {
    const effect = BELL_EFFECTS[phase];
    return (
      <div className={`bs-sequence-art-frame bs-sequence-art-frame--bell-ringer is-${attackType}`} aria-hidden="true">
        <div className="bs-sequence-art-canvas bs-sequence-art-canvas--attack">
          {effect && (
            <div className={`bs-bell-effect bs-bell-effect--${effect.className}`}>
              <img src={effect.src} alt="" />
            </div>
          )}
          {phase === 'bell-impact' && <div className="bs-bell-impact-flash" />}
          {phase === 'bell-shockwave' && <div className="bs-bell-impact-flash is-trail" />}
        </div>
      </div>
    );
  }

  if (phase.startsWith('hound-')) {
    const effect = HOUND_EFFECTS[phase];
    return (
      <div className={`bs-sequence-art-frame bs-sequence-art-frame--shadow-hound is-${attackType}`} aria-hidden="true">
        <div className="bs-sequence-art-canvas bs-sequence-art-canvas--attack">
          {phase === 'hound-dash' && <div className="bs-hound-motion-trail" />}
          {effect && (
            <img
              className={`bs-hound-slash bs-hound-slash--${effect.className}`}
              src={effect.src}
              alt=""
            />
          )}
          {phase === 'hound-impact' && <div className="bs-hound-hit-flash" />}
        </div>
      </div>
    );
  }

  if (phase.startsWith('butler-')) {
    const effect = BUTLER_EFFECTS[phase];
    return (
      <div className={`bs-sequence-art-frame bs-sequence-art-frame--butler is-${attackType}`} aria-hidden="true">
        <div className="bs-sequence-art-canvas bs-sequence-art-canvas--butler">
          <div className="bs-butler-effects">
            {effect && (
              <img
                className={`bs-butler-slash bs-butler-slash--${effect.className}`}
                src={effect.src}
                alt=""
              />
            )}
            {phase === 'butler-follow-through' && <div className="bs-butler-follow-impact" />}
            {phase === 'butler-impact' && <div className="bs-butler-impact-flash" />}
          </div>
        </div>
      </div>
    );
  }

  if (phase.startsWith('hanging-')) {
    const strike = phase === 'hanging-strike-one'
      ? { src: '/images/hanging-lady-strike1.png', placement: 'one' }
      : phase === 'hanging-strike-two'
        ? { src: '/images/hanging-lady-strike2.png', placement: 'two' }
        : phase === 'hanging-strike-three'
          ? { src: '/images/hanging-lady-strike4.png', placement: 'three' }
          : null;

    return (
      <div className={`bs-sequence-art-frame bs-sequence-art-frame--hanging-lady is-${attackType}`} aria-hidden="true">
        <div className={`bs-sequence-art-canvas bs-sequence-art-canvas--hanging-lady bs-hanging-lady-phase-${phase}`}>
          <div className="bs-hanging-lady-effect">
            {phase === 'hanging-charge' && (
              <div className="bs-hanging-charge">
                <img src="/images/hanging-lady-charge.png" alt="" />
              </div>
            )}
            {phase === 'hanging-release' && (
              <>
                <img className="bs-hanging-release-charge" src="/images/hanging-lady-charge2.png" alt="" />
                <img className="bs-hanging-release-strike" src="/images/hanging-lady-strike3.png" alt="" />
              </>
            )}
            {strike && (
              <div className={`bs-hanging-impact-point bs-hanging-impact-point--${strike.placement}`}>
                <img src={strike.src} alt="" />
                <i className="bs-hanging-ground-impact" />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const effect = WELL_EFFECTS[phase];
  if (!effect) return null;
  return (
    <div className={`bs-sequence-art-frame bs-sequence-art-frame--wellspeaker bs-sequence-phase-${phase}`} aria-hidden="true">
      <div className={`bs-sequence-art-canvas bs-sequence-art-canvas--wellspeaker bs-well-effect-canvas bs-well-effect-canvas--${phase}`}>
        <div className={`bs-well-splash bs-well-splash--${phase}`}>
          <img src={effect.src} alt={effect.alt} />
        </div>
      </div>
    </div>
  );
}
