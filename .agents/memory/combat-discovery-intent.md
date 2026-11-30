---
name: Combat and discovery intent
description: Preserve continuous combat, mysterious passive fortune, and earned potion knowledge.
---

Combat should progress after one Attack click, with pauses for significant dialogue, Fear, phases and item choices. Exploration Luck must follow the room's actual hazards and objects; combat fortune is passive, not a repeated Luck button.

**Why:** The user wants story-driven confrontations without repetitive clicking, and discoveries that feel grounded in the Manor rather than arbitrary rewards.

**How to apply:** Keep the existing combat balance while improving presentation. The Shadow Hound never speaks; the Bat Swarm only gradually reveals a human presence.

Potions begin unidentified by colour. Their effects and true names are learned through use, and that knowledge survives later histories.

**Why:** The user explicitly treats unidentified potions as a discovery mechanic and says identification is permanent.

**How to apply:** Do not expose an unknown potion's effect in its inventory description or tooltip; retain knowledge across loading, death and restarting.

Fast victories reveal less dialogue. Half- and quarter-health dialogue belongs only to live combat; missed lines are skipped on death or a phase ending. Defeat screens contain only the enemy's defeat narrative.

**Why:** The user wants longer encounters to reveal more story without awkwardly replaying skipped dialogue after victory.

**How to apply:** Keep dialogue thresholds separate from terminal outcomes when adding weapons, weaknesses, or boss phases.

Exploration Luck has its own coin identity: a 2-second coin sequence completes before any 2-second Fear candle sequence, and both finish before the Luck result appears. Compress complete timelines; never truncate their final reveal. Narrative and stat consequences are separate.

**Why:** The user wants suspense and explicitly forbids overlapping Luck and Fear animations.

**How to apply:** Preserve sequential transitions and reward confirmation, including fatal outcomes.

Final enemy defeats need a brief atmospheric pause before the defeat narrative. A boss phase change is not a victory: preserve its transformation instead of presenting a normal defeat.

**Why:** The user wants time to register “I defeated the enemy” before seeing that it is gone.

**How to apply:** Apply defeat presentation only to completed encounters, not intermediate boss phases, and keep follow-up rewards behind the victory acknowledgment.

Persist completed outcomes before cosmetic delays; any zero-health portrait snapshot is display-only.

**Why:** Closing or refreshing during an animation must not lose earned progress or allow the final blow and its rewards to be credited twice.

**How to apply:** Save the resolved outcome and confirmation queue first, then reveal them after the animation. Never autosave the temporary combat snapshot.

Encounter introductions stay in the room as an overlay: leave the status rail visible, fit the full encounter illustration inside the room-art column, and replace the right utility rail with the encounter text and actions. Long narratives page inline so Begin Combat and Leave remain visible.

**Why:** The user wants the monster to feel present in the room, not like a separate page, while preserving the existing manor layout and explicit combat choice.

**How to apply:** Keep encounter art contain-fit and non-interactive, avoid a floating framed dialog, and reserve the bottom of the narrow encounter rail for its two actions. Use the real room-art and sidebar containers rather than a second viewport grid: duplicated geometry drifted at responsive breakpoints. Page only on measured rendered-text overflow, after fonts and resizing; character budgets created unnecessary paging and empty space.

Battle presentation separates player information on the left, the monster/art/combat log/HP in the center, and the current interaction on the right. Maximum HP determines track length; do not normalize every creature to an equally long bar.

**Why:** The user wants “Me / Monster / Current interaction” to be immediately understandable, and stronger creatures to look more substantial without duplicating combat events in the dialogue area.

**How to apply:** Keep outcomes in the central log, contain-fit full monster illustrations, and preserve a common HP-length scale. The shared FEAR display uses ten positions in one row.

When maximum health tuning changes, ongoing saved fights retain their saved current and maximum HP; new encounters use the new values.

**Why:** Refilling or resetting a fight on load would erase damage already earned by the player.

**How to apply:** Preserve explicit saved combat health and use historical defaults for older saves missing their maximum, rather than silently applying new encounter tuning.

Attack presentation categories are separate from damage. Their roll must not change the existing combat results.

**Why:** Adding a new random draw before existing checks can silently change armor, Fear, Luck, and narrative outcomes.

**How to apply:** Roll the presentation category only after the exchange's existing random checks resolve; keep damage and special abilities on their existing rules.

The Watcher, Wellspeaker, Bell Ringer, Keeper, Butler, Shadow Hound, Bat Swarm, and Hanging Lady use 50% standard, 30% special, and 20% critical presentation rolls. Other enemies using the global roll retain 55/30/15. When an enemy attack also causes FEAR, present it with critical visual effects while preserving its rolled category and damage.

**Why:** The user explicitly raised the critical presentation chance for these eight monsters while keeping FEAR presentation separate from combat results.

**How to apply:** Apply 50/30/20 only to the eight named monsters. Keep 55/30/15 for other global-roll enemies, including Blackthorn's human phase, and use a critical visual override for FEAR-causing hits without changing damage.

The Kindred alone uses a 30% Standard, 30% Interred, 30% Remembered, and 10% simultaneous Critical + FEAR presentation. Keep the Remembered effect anchored at the lantern and the Interred effect on the ground; stagger their brightest peaks by 75 ms.

**Why:** The user approved these Kindred-specific presentation odds and the dual-origin critical effect.

**How to apply:** Roll only after combat resolution and keep it presentation-only; the combined visual does not replace or alter the existing FEAR and damage mechanics.

For Lord Blackthorn's human phase, preserve the global 55/30/15 roll: standard maps to Standard Curse, while special and critical map to Ultimate. FEAR continues to use the critical visual override and therefore also maps to Ultimate.

**Why:** The user chose the existing global roll instead of a Blackthorn-only 55/35/15 distribution, which totals 105%.

**How to apply:** Keep this mapping in presentation code, gate it to the human phase, and do not change damage or attack-category rolls.

Lord Blackthorn's transformed form uses three special-only attack variants: Void Meteor (35%), Falling Star (35%), and Solar Rupture (30%). Do not integrate the Standard Attack mockup.

**Why:** The user approved these transformed-form variants and weights, and explicitly excluded the Standard Attack mockup.

**How to apply:** Roll one variant after the existing exchange checks only when transformed Blackthorn lands a strike. Keep damage and abilities unchanged; preserve the global roll for other monsters and Blackthorn's human phase.

For the Void Meteor variant, the user confirmed a 300 ms Recovery phase.

**Why:** The brief specified Recovery effects but omitted its duration, so 300 ms was initially an assumption.

**How to apply:** Treat 300 ms as approved for Void Meteor rather than a provisional timing.
