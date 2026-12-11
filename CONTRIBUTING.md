# Contributing to AURA

Keep AURA fast, local and useful without a connection. Discuss substantial behaviour changes in an issue before implementing them.

1. Install the dependencies and generate synthetic fixtures using the instructions in README.md.
2. Make a focused change. Preserve source audio and existing library data.
3. Run `npm test`; run `npm run verify:ui` for playback or interface changes.
4. For Android changes, run the Android build script with its JVM tests and lint checks.
5. Describe the user-visible result, validation and any device coverage limits in your pull request.

Use synthetic or freely redistributable fixtures. Never commit recordings from a personal collection, library databases, access tokens, signing keys, build caches or generated release packages. Include reproduction steps and platform/version details with bug reports; redact private filenames when appropriate.

Changes to AURA Pack must remain compatible with the documented version or introduce an explicit format version. Keep metadata parsing bounded and network operations opt-in. Prefer small dependencies and measurable performance improvements.

By contributing, you agree to distribute your contribution under the project's GPL-3.0-or-later licence.
