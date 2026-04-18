# Fork Information

- **Forked from:** [activepieces/activepieces](https://github.com/activepieces/activepieces)
- **Fork date:** 2026-04-16
- **Fork commit:** `bc4bda14af21517901ce313a1b9f9fde2ccfd111` — fix: provision user invitations across platforms during signup (#12653)

# Architecture Changes

1. The Enterprise Code is deeply integrated with the MIT code. This is NOT just limited to the ee/ folder as the documentation states as 1000s of points in the MIT code reference the enterprise code. All of this has been removed leaving only MIT code that does not depend on the Enterprise Code.
2. The telemetry settings in the repo were aggressive. Segment, Posthog, ..., all get a copy of your data and all LLM calls you place in the platform. This has been removed.
3. Translations were deeply integrated. The only language supported is now English.
4. Security was a joke before. Each piece was it's own publishable NPM package. The platform would find an install pieces at runtime, executing arbitrary code from unkown sources. It was inpossible to know what the full scope of dependencies on the actual packages were. Now everything in the repo is a workspace package of a single pnpm workspace lock.
5. Pieces, the unit of functional work, ARE NOT RUNTIME MUTABLE.