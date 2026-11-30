---
name: Map navigation intent
description: Immersion and visual hierarchy constraints for the Interactive Map and Map Drawer
---
The Interactive Map is the primary visual representation of room connections, accessibility, and progression. Keep lock/key indicators attached to room nodes, not repeated in a text list below the map. Preserve the inspectable blueprint-style zoom, with all map-related elements enlarging together, including additional exits.

**Why:** The user values spatial information and readable zoom, while duplicate labels create clutter and visually detached controls break the expanded view.

**How to apply:** Keep map controls within the same zoomed visual unit and retain node-based lock/key indicators when refining map layout. Reserve the full overflow area independently of preview state so the map controls stay fixed across rooms.

The local-map overflow disclosure must be a real, clickable control, and each overflow room must remain navigable. Prefer Front Gate for overflow from Entrance Hall and Entrance Hall for overflow from Servant Corridor.

**Why:** the user clarified that Front Gate should overflow from Entrance Hall, and that Entrance Hall should overflow from Servant Corridor.

**How to apply:** Keep these two route-specific overflow preferences, retain the exit availability gates, and verify both opening the overflow and navigating through its room buttons.

First entry into the Secret Tunnel requires a Lantern or a Matchbox with a remaining charge. Light the wall lanterns on entry; later visits need no light source.

**Why:** the tunnel is too dark to navigate before its wall lanterns are lit, but remains illuminated after the first safe entry.

**How to apply:** Keep the secret route's existing discovery gates, present “THE DARK BELOW” when a reachable first entry is attempted without light, and consume one Matchbox charge only when it is used to light the wall lanterns.

The Map Drawer should feel like an exploration journal rather than a checklist. Do not prefix rooms with numbers. Reveal region names only after a room in that region is discovered, and reveal room names individually after a visit or explicit in-world discovery. Keep currently reachable unknown exits navigable with neutral labels, and exclude future-only rooms such as Tower Observatory until intentionally released.

**Why:** The user wants exploration and discovery preserved, with the Map Drawer useful for navigation but not a spoiler catalogue.

**How to apply:** Derive progressive visibility from saved visits, clues, and discoveries where possible; preserve legacy saves and keep this filtering separate from local Interactive Map behavior. Use unnumbered names and never expose unvisited room or region names.

The Interactive Map's hover zoom activates only after a 350 ms mouse pause; leaving sooner cancels activation. Once zoomed, it stays active through room navigation and exits only after the pointer remains outside for 250 ms. Keyboard focus can still activate zoom immediately.

**Why:** The user wants to avoid accidental zooms while the cursor passes through the sidebar, and to keep multi-room navigation smooth after intentional activation.

**How to apply:** Preserve the 350 ms activation delay, cancel it when the pointer leaves early, defer exit by 250 ms, and do not reset zoom merely because the player moved rooms. Keep keyboard focus as an accessible immediate path.

The local map can use very faint CSS-only atmosphere keyed to the current room's established Map Drawer region. Keep nodes, routes, and labels visually dominant. Moor Gate has a reserved theme, but do not create a room or route solely to display it.

**Why:** The user approved region-specific map atmosphere while explicitly rejecting image-like backdrops, decorative illustration, new room shapes, and extra navigation geometry.

**How to apply:** Use only low-opacity gradients and patterns behind map content, based on existing region assignments; keep any future-only region styling dormant until its room exists.
