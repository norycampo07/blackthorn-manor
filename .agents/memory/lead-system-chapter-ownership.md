---
name: Lead system chapter ownership
description: Narrative chapter ownership for Memoranda and Lead classification, which can differ from Map Drawer room regions.
---

The Map Drawer and existing Memoranda region assignments now follow the user's clarification: Cellar, Secret Tunnel, Trophy Room, and Hidden Passage belong to Blackthorn Wing; Ritual Chamber, Forbidden Ritual, and Crimson Eye Opened belong to Original Manor; Barricaded Hall is the only Decline Wing room. These region labels are distinct from narrative chapter ownership.

**Why:** The user clarified that these rooms and Memoranda belong to narrative chapters rather than their prior Map Drawer groupings.

**How to apply:** Preserve these region assignments when changing the Map Drawer or cataloging Memoranda. Use the story chapter outline separately when proposing chapter-based Leads. Do not recreate a Below the Manor drawer group for these rooms.

Each Lead uses an explicit activation rule; by default, acquiring any linked Memoranda entry activates it, without requiring an order unless the Lead says otherwise. A specific Lead may instead activate through a story event, room discovery, puzzle completion, or boss defeat. Awakening activates after the Mysterious Room sequence and completes when the Original Manor completion sequence has been viewed. Story-generated Leads may use story-event activation. The incomplete Grand Ballroom and Music Room sub-stories should have inactive Lead placeholders in the catalog, not active Leads; their placeholder status does not mean the stories are complete. For Water Remembers, room-action and encounter names are event references, not Memoranda links.

Adrian’s Investigation activates only when the reconstructed Adrian Blackthorn’s Journal is acquired and either the Passage Inscription or Carved Writings entry is acquired. Its Winding Passages puzzle completion only completes the Lead after activation.

**Why:** The user approved inactive placeholders for the pending sub-stories, chose event references for Water Remembers, clarified that linked-entry activation is only the default, specified Awakening’s milestones, and required the reconstructed journal as a prerequisite for Adrian’s Investigation.

**How to apply:** Keep the Ballroom and Music Room placeholders inactive until their configured story triggers occur. Use explicit activation overrides for event-, discovery-, puzzle-, or boss-based Leads; do not require Memoranda for those. Treat Awakening’s milestones as stated above. For Adrian’s Investigation, require the journal and one of the two passage clues, in any order; do not mark it complete from puzzle state before it activates. Do not treat event references as saved Memoranda. Do not implement Leads or chapter registration based on review materials alone.

Current Leads replaces Relic Status above the Interactive Map; remove the House Whispers panel while preserving gameplay effects. Resolved Leads are saved internally, not displayed inside Memoranda. Leads remain a separate system from Memoranda.

**Why:** The user approved the panel replacement and clarified that resolved Leads should be saved internally because Leads are separate from Memoranda.

**How to apply:** Keep Memoranda focused on its existing entries. Do not add a Resolved Leads section or drawer without further approval. The user approved the shared-description-space mockup.

Only truncated Lead descriptions expand. Expanding the second Lead shortens the third, and expanding the third shortens the second. Never shorten the top-most Lead to expand either of those. The maximum block size is the header plus three Leads, each with one title and two allocated description lines, with no extra spacer above the map.

Expanding the top Lead displaces Lead 2 and shortens Lead 3 first, if present. If more space is needed, shorten both Leads 2 and 3, down to titles only. Use the available maximum block space without moving the map.

**Why:** The user approved the layout and finalized the top Lead's expansion order, while requiring every Lead title to remain visible.

**How to apply:** Detect truncation against the normal two-line allocation, redistribute the six description lines when expanding, and keep the map position stable without reserving additional height.

Chapter II supporting Leads are prioritized: The Witness Bound Below, The Staff's Missing Records, The Unnamed Heir, then The Children of the Manor. When a visible Lead is replaced, the incoming Lead begins fading in halfway through the outgoing Lead's fade so both briefly overlap.

**Why:** The user approved surfacing the Blackthorn Dagger investigative thread before other Chapter II Supporting Leads and requested an overlapping, mid-fade replacement.

**How to apply:** Preserve this order when Current Lead slots are limited. Use the overlap for completion, hidden-Lead promotion, and priority-based replacements; avoid an empty gap between Leads.

The Current Leads header stays outside a fixed-height journal-style backdrop. The backdrop fits three full Lead entries and a subtle bottom-right “Review Memoranda →” link; it should not look like a UI card.

**Why:** The user approved the journal insert as a visual transition between Current Leads and the Interactive Map, while requiring a stable map position.

**How to apply:** Keep the heading outside the backdrop, preserve the fixed three-Lead capacity, and route the link to the general Memoranda drawer.

The supplied Story Chapters document is lore reference only, not a statement of what the game has registered in code. The user selected its ten-chapter numbering for the Lead proposal. Its top list calls Chapter V “Original Manor,” while the detailed section calls it “Beneath the Manor.” It places “The Edge of the Estate” at IX and “The Moor Gate” at X.

**Why:** The user chose ten chapters after the Lead brief and attached outline disagreed on the count; the attached outline also has a Chapter V naming variation.

**How to apply:** Use the ten-chapter outline for chapter-based Lead proposals, treating “Original Manor” and “Beneath the Manor” as the same Chapter V pending any title revision. Do not imply that the outline is formally registered in the game.
