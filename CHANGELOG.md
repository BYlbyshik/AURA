# Changelog

## 0.3.12 (Android)

- Use an adaptive launcher icon with a full dark background, a larger AURA mark and support for themed icons. The music widget keeps its existing artwork.

## 0.3.11

- Add the Android 0.3.11 APK to the same release, retaining the 0.3.5 signing certificate and increasing its version code for in-place updates.
- Derive Android version metadata and the output filename from the project version; require explicit opt-in before generating a new signing identity.

- Make Telegram API ID and API Hash optional. A BotFather token alone uses cloud mode with a 20 MB inbound limit (50 MB outbound).
- Add clear 20 MB / 2000 MB mode indicators. Saving optional credentials with a connected bot downloads the verified component if necessary and activates local mode. Credentials saved before connecting the token are applied when the bot is connected.
- Return to standard mode and remove API credentials in one action, preserving the paired owner. Only erase credentials after local logout succeeds.
- Keep cloud polling available while preparing the component; failed or cancelled downloads do not interrupt the cloud bot.

## 0.3.10

Windows local Telegram API and optional components.

- Download verified Telegram Bot API and FFmpeg packages from Settings → Components, with stable progress and cancellation. The main installer and portable package no longer carry either executable.
- Run the official local Bot API on loopback only, restricted to the configured bot. Receive large files without the cloud Bot API download limit; send originals up to Telegram’s 2000 MB limit. Keep owner-only authentication and import filters.
- Encrypt the user’s API ID / API Hash with Windows protected storage. Preserve owner pairing when switching API modes, stop the bot when the local server exits and never silently fall back to the cloud.
- Brand the Windows installer with AURA artwork, readable Russian/English copy, a folder picker and installation stages. Preserve silent update arguments and existing decoder installations.
- Move downloaded components with the selected data location. Leave Android at 0.3.5; its Telegram client can use the Windows-hosted bot.

## 0.3.9

Windows Telegram integration, built on 0.3.8 with the complete Orbit queue and favourites bridge.

- Connect a private Telegram bot from Settings and pair its sole owner using a one-time, ten-minute code displayed in AURA. Reset ownership locally to revoke access and invalidate old buttons.
- Browse the library, audiobooks, playlists and favourites, search, listen in Telegram, download originals and control PC playback with inline buttons.
- Upload audio or AURA Packs from the owner’s private chat into the running server’s normal import pipeline, including filtering and duplicate detection.
- Encrypt bot tokens with the OS credential service; keep Telegram credentials outside library exports. Reject group access and all non-owner library operations.
- Prepare Telegram-compatible listening copies when needed, retaining original bytes. Cloud Bot API limits are shown explicitly: 20 MB inbound and 50 MB outbound per file.

## 0.3.8

- Share the current queue and favorite state with the Orbit music widget.
- Accept track-specific favorite changes from Orbit while the current track is still selected.

## 0.3.7

Windows update. Adds a local connection to the Orbit music widget, including the current track, cover, transport controls, and AURA's visualizer. Fixes artwork loading at cold start on the home screen and in the mini player.

## 0.3.6

Windows update hotfix; Android remains at 0.3.5.

- Replace the PowerShell installer script with a small Windows executable, avoiding PowerShell module and detached-console failures.
- Require helper acknowledgement before closing AURA; show a retryable error when the helper cannot start.
- Wait for the old process and portable launcher, verify the installed version and preserve custom installation directories.
- Stage and verify portable replacements on the destination disk, with rollback if post-install verification fails.
- Ensure the old application exits after saving data and accepting the update handoff.

## 0.3.5

- Add a Shuffle / Sort library button with saved author, album/book, title, chapter number and ascending/descending order.
- Use numeric title sorting so chapter 2 precedes chapter 10. Use disc/track tags when available, keeping books grouped.
- Keep shuffled library order stable across rendering and filtering; start playback in the visible order.
- Preserve disc/track numbers and album artist in new imports and shared packages on Windows and Android.

## 0.3.4

- Accept HTTP/HTTPS server addresses, domains, reverse-proxy paths, IPv4 and IPv6, including VPN address ranges.
- Allow local and common VPN peers by default. Add an explicit server setting for other remote peers, and a selector for the address used in share links.
- Add GitHub release checks and verified background update downloads. Windows applies ready updates on exit; Android uses its normal install confirmation and verifies the APK package and signing certificate.
- Add a Windows data-folder selector with reviewed migration, file verification, atomic location switching and recovery when the data drive is unavailable.
- Keep existing data intact on failed migration and move app copies only after verification. Installation directory selection remains available in the Windows installer.

## 0.3.3

- Add reactive and ambient visual modes to Settings, preserving the existing desktop audio response and Android ambient default.
- Feed Android visuals from AURA’s own audio session when explicitly enabled and permitted. Release capture when the visual screen is hidden, paused or disabled.

- Stop transfer-progress flicker on Android and Windows by keeping the status card, signal animation, progress meter and byte counter in place between updates.
- Coalesce byte updates to at most four paints per second, with immediate stage changes and completion updates.
- Reserve space for the byte counter so starting a download does not shift the layout or scroll position.
- Verify rapid progress bursts, stable DOM nodes, unknown-to-known totals and cancellation of pending paints when saving begins.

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
