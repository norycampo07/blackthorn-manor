---
name: Mockup sandbox build environment
description: Why standalone Vite builds for the mockup sandbox need explicit routing environment values.
---
The mockup sandbox build reads `PORT` and `BASE_PATH` while loading its Vite configuration, even when running a static production build.

**Why:** A build invoked outside the managed workflow can fail before compilation if either environment variable is missing.

**How to apply:** When building locally, supply temporary values such as `PORT=5173` and `BASE_PATH=/`; the managed workflow supplies its own values.
