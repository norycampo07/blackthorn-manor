---
name: Map navigation intent
description: Immersion and visual hierarchy constraints for the Interactive Map and Map Drawer
---
The Interactive Map is the primary visual representation of room connections, accessibility, and progression. Keep lock/key indicators attached to room nodes, not repeated in a text list below the map. Preserve the inspectable blueprint-style zoom, with all map-related elements enlarging together, including additional exits.

**Why:** The user values spatial information and readable zoom, while duplicate labels create clutter and visually detached controls break the expanded view.

**How to apply:** Keep map controls within the same zoomed visual unit and retain node-based lock/key indicators when refining map layout. Reserve the full overflow area independently of preview state so the map controls stay fixed across rooms.

The Map Drawer should feel like an exploration journal rather than a checklist. Do not prefix rooms with numbers. Reveal region names only after a room in that region is discovered, and reveal room names individually after a visit or explicit in-world discovery. Keep currently reachable unknown exits navigable with neutral labels, and exclude future-only rooms such as Tower Observatory until intentionally released.

**Why:** The user wants exploration and discovery preserved, with the Map Drawer useful for navigation but not a spoiler catalogue.

**How to apply:** Derive progressive visibility from saved visits, clues, and discoveries where possible; preserve legacy saves and keep this filtering separate from local Interactive Map behavior. Use unnumbered names and never expose unvisited room or region names.
