# Changelog

## 0.3.2

Android hotfix:

- Fix the Share tab failing to open: the offline WebView blocked the bundled `server-ui.js` module.
- Centralise the Android UI asset policy and verify that every script and stylesheet referenced by the entry page is both bundled and permitted.
- Keep local-only asset restrictions and the existing library data unchanged.

## 0.3.1

- Give the radial spectrum its own responsive field and fit all rays together, preserving peak proportions without flat clipping edges.
- Read floating-point audio spectra to retain differences in loud passages; reserve tall excursions for actual musical peaks.
- Simplify LAN sharing to a single address with no access key. Sharing remains explicitly enabled and read-only within the local network.
- Compare track hashes before transfer and download only missing audio, with animated connection, download and local-save stages.
- Restore complete playlists without creating identical copies on repeated synchronisation.
- Add Russian screenshots prepared for Telegram, alongside the English repository screenshots.

## 0.3.0

- Add a first-launch setup and six bundled interface languages; regenerate README screenshots in English.
- Add duration, unknown-duration and lossless import filters, with a 30-second default threshold and detailed skipped-file reports.
- Add duration filtering and reviewed bulk removal for existing library records, preserving source media.
- Enable selection only in the package builder and fix checkbox clicks starting playback.
- Remove former package quotas and verify ZIP64 interoperability beyond 2,000 entries and an 8 MiB manifest.
- Stabilise equalizer band positions and replace native focus rectangles with custom tracks and keyboard focus glows.
- Expand the home spectrum and increase expressive radial peak travel without covering the track caption.
- Add storage clearing with three sequential confirmations and a final typed phrase, preserving external sources and app preferences.
- Bind thumbnail and full-screen artwork to track hashes inside packages and LAN transfers.
- Read neighbouring artwork and repair existing covers from an explicitly selected source folder.

## 0.2.0

- Replace full-catalog JSON rewrites with SQLite on Windows and per-track storage on Android.
- Extract embedded artwork and detailed source tags off the desktop control path.
- Add local acoustic duplicate detection and quality-based replacement with preserved user state.
- Add an original listening room, larger controls, press feedback and revised visual effects.
- Add an Android home-screen playback widget and refresh the AURA icon.
- Remove the online music catalogue.
- Preserve version 0.1 library backups during migration.

## 0.1.0

- Initial Windows and Android offline player, playlists, equalizer, AURA Pack sharing and optional LAN transfer.
