---
name: Memoranda reading state
description: Player-facing expansion and read-state behavior for new Memoranda entries.
---

New Memoranda entries should open expanded on the player's first visit and remain expanded for as long as the Memoranda drawer stays open. Marking an entry as read must not collapse it; collapse expanded entries after the drawer closes.

**Why:** The user wants players to have time to read new entries without the interface closing them on a timer.

**How to apply:** When changing Memoranda unread indicators or entry expansion, separate read-status timing from visual collapse. Closing or switching away from the Memoranda drawer ends that visit.
