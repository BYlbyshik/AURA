<div align="center">
  <img src="ui/logo.svg" width="104" alt="AURA logo" />
  <h1>AURA</h1>
  <p><strong>Your collection. Your frequency.</strong></p>
  <p>An offline music library for Windows and Android, with expressive visuals and local control.</p>
  <p><a href="#get-started">Get started</a> · <a href="#build-from-source">Build</a> · <a href="docs/FORMAT.md">AURA Pack format</a> · <a href="docs/GUIDE.md">User guide</a></p>
  <img alt="Windows x64" src="https://img.shields.io/badge/Windows-x64-9eafff" />
  <img alt="Android 8 and later" src="https://img.shields.io/badge/Android-8%2B-b8a0ff" />
  <img alt="GPL version 3 or later" src="https://img.shields.io/badge/License-GPL--3.0--or--later-f0a0d4" />
</div>

![AURA listening room](docs/screenshots/listening.png)


## A library that stays yours

Import audio from your device, keep the original bytes, and listen without an account or a connection. AURA has no online music catalogue, ads, analytics or subscription. Network access is used for optional connections to your AURA server and GitHub update checks. Automatic update checks can be disabled in Settings.

- **Library order:** a Shuffle / Sort button with saved author, album/book, title, disc and chapter order. Numeric sorting puts chapter 2 before chapter 10; shuffled order stays stable while browsing.
- **Private Telegram bot (Windows host):** connect a BotFather token in Settings, pair one owner with a ten-minute one-time code, browse music and books, listen in Telegram, download originals, upload to the normal import pipeline and control PC playback. Reset owner access from AURA. Tokens use OS-protected storage and never enter AURA Packs. Cloud limits are 20 MB inbound and 50 MB outbound. The optional local Bot API accepts larger downloads without the Bot API size limit and sends originals up to 2000 MB; see [Components](docs/COMPONENTS.md).
- **My Wave:** shuffle your collection, favourites or a playlist, with random, balanced and less-played modes.
- **Visual response:** choose music-reactive or ambient animation in Settings. Android reactive mode uses only AURA’s audio session and requests the system audio permission when enabled; ambient mode needs no permission. If the device cannot supply spectrum data, the ambient animation remains available.
- **Orbit music widget on Windows:** Orbit can control AURA playback and display its current track and visualizer. The bridge shares data through the current Windows user's local application data only while the music widget is visible.
- **A listening room:** artwork, a coloured spectrum, gentle motion and direct playback controls. Visual styles, palettes and intensity are adjustable; motion can be disabled.
- **Sound controls:** a real ten-band equalizer, preamp, presets, playback speed, repeat, sleep timer and a saved queue.
- **A detailed collection:** embedded or neighbouring JPG/PNG/WebP artwork, original file tags, genres, styles and technical information. Personal edits stay in AURA; source files are not rewritten.
- **Smart import:** SHA-256 catches identical files. Local acoustic fingerprints can recognise the same recording across encodings and filenames. A preferred copy keeps favourites, notes, manual edits, playlist positions and playback references.
- **Import your way:** skip tracks under 30 seconds by default, change the threshold, exclude unknown durations, or accept lossless audio only. Existing tracks can be filtered by duration and reviewed for removal; source audio is retained.
- **Share a whole playlist:** `.aurapack` contains the audio itself plus AURA metadata. Or share an unmodified audio file. Choose **Create package** to open a dedicated library selection mode. Normal library browsing has no checkboxes. Android uses the system share sheet; Windows saves a file to attach in your messenger.
- **Open first, save later:** opening an audio attachment offers temporary listening or an explicit save to the collection.
- **Android playback:** background service, notification and lock-screen controls, plus a home-screen widget with artwork and transport controls.
- **Self-hosted transfer:** an optional Windows LAN server connects with a single address, compares collections and downloads only missing audio, with animated progress. No access key is required. Switch it off after downloading; playback remains offline.

| Library | Sound and effects |
| --- | --- |
| ![Library](docs/screenshots/library.png) | ![Equalizer](docs/screenshots/equalizer.png) |

Screenshots use generated test audio and original AURA artwork. The interface includes Russian, Belarusian, Ukrainian, English, German and French. The screenshots above show the English interface; all language dictionaries are bundled for offline use.

## Get started

The first launch walks through language, effects and library preferences, then offers file/folder import or a skip. You can reopen setup or change language in Settings.

![First-time setup in English](docs/screenshots/onboarding.png)


**Windows 0.3.11 makes Telegram API credentials optional: a BotFather token enables 20 MB inbound cloud mode; adding API ID and API Hash prepares large-file mode automatically. Owner-only access and the complete Orbit integration are preserved.** Install this hotfix once using [Windows Setup or Portable](https://github.com/BYlbyshik/AURA/releases/tag/v0.3.11); the broken updater in 0.3.4–0.3.5 cannot reliably install its own repair. The same [0.3.11 release](https://github.com/BYlbyshik/AURA/releases/tag/v0.3.11) also includes the Android APK, signed with the existing release certificate for installation over 0.3.5. Install over the existing app to preserve your collection.

Use the packages attached to a published release, or build them yourself:

| Package | Behaviour |
| --- | --- |
| Windows Setup | Installs AURA, adds shortcuts, registers audio formats, `.aurapack` and `aura://` links. Choose your default player in Windows Settings. |
| Windows Portable | Runs without installation. The default data folder is `%APPDATA%/AURA`; choose a different data folder in Settings. It is not automatically a USB-contained library mode. |
| Android APK | Android 8+, arm64-v8a / armeabi-v7a / x86_64. Signed with the project’s existing release certificate. |

Windows packages are not commercially code-signed. Android application data is private to the app and is removed when the app is uninstalled. Export your collection before removing it or moving to a new device.

Add files or a folder from **Add music**. If an existing track has no image, use **Settings → Load artwork from folder** and choose the original music folder. This updates matching records without importing new audio. Embedded images take priority over same-name sidecars, then `cover`, `folder` or `front` images. Use **Sound and effects** for the equalizer and visual preferences. On Android, add the **AURA** widget through your launcher's widget picker. The desktop library folder can be opened from Settings.

### Duplicate detection and quality

Smart import is enabled by default and can be disabled in Settings. It first compares file hashes, then checks up to twelve candidates with similar duration, prioritising matching artist/title tags. Small locally decoded excerpts are compared using a cached spectral fingerprint. Audio never leaves the device.

A preference score uses lossless status, bit depth, sample rate, codec and bitrate; a compressed replacement must score over 8% higher. This is a practical heuristic, not a measurement of the source recording. Converting MP3 to FLAC or increasing bitrate does not restore lost detail. Remasters, edits, short clips and substantially different versions may remain separate. Unsupported Android fingerprint decoders fall back to exact-file checks.

Replacement preserves the previous audio file in the internal `media` folder. This takes additional space and currently requires manual recovery if needed. AURA Pack imports use exact content hashes to preserve the sender's playlist structure; acoustic matching currently applies to ordinary audio-file imports.

### Audio support

MP3, FLAC, WAV, AAC/M4A, ALAC, Ogg/Vorbis, Opus, AIFF, APE, WavPack, DSF/DFF and other supported audio containers. Windows uses Web Audio with an optional downloadable local FFmpeg fallback; Android uses LibVLC. Support depends on the contained codec and file integrity.

Windows visuals react to the actual audio analyser. Android visuals are decorative and do not request microphone access. Original files are retained unchanged, while output resolution depends on the operating system, device and audio processing. Bit-perfect output, exclusive WASAPI, native DSD output, gapless playback and crossfade are not claimed in this release.

## Storage and transfer

**Clear AURA storage** removes the app's local collection, playlists, artwork, history and cache through three confirmations, ending with an `AURA` text check. Original files in external folders and downloaded source packages remain untouched. Language and app preferences are kept; LAN sharing is stopped.


Windows uses a local SQLite catalogue, separate artwork files and background metadata workers. Android stores compact state and individual track records. Large covers and complete source tags are loaded on demand, while lists render in batches of 80 entries. Existing version 0.1 libraries migrate locally and keep their original `library.json` backup.

AURA Pack v1 is a ZIP/ZIP64 containing `manifest.json` and unmodified audio files. Small and full-screen artwork are embedded in the manifest and bound to the track hash, so covers also travel through LAN sharing without requiring the original neighbouring JPG. Imports validate paths, sizes, SHA-256 hashes and playlist references. AURA has no fixed package-size, track-count or manifest-size quota. ZIP64 supports large archives; practical capacity depends on storage, memory and the receiving messenger. Import filters also apply to packages and prune excluded playlist references. Reimporting a pack skips identical audio but creates a separate copy of its playlists. See [the format specification](docs/FORMAT.md).

The server is disabled by default. Clients accept HTTP/HTTPS domains, public IPs, IPv6 and VPN addresses, with an optional reverse-proxy path. Incoming local and common VPN peers are allowed by default; enable **Allow connections from any network** explicitly for other remote peers. Sharing is read-only and requires no key. Browser-origin requests remain blocked. `GET /v1/library` compares SHA-256 identities; `POST /v1/bundle` downloads only requested audio. Plain HTTP is unencrypted.

On Windows, **Settings → Data location** previews a new folder and available space before moving music, artwork, SQLite data, decode cache, downloaded components and update packages. Files are verified before the old app copies are removed. Original imported files are untouched. A small startup location record and some Windows application files remain in AppData; future browser cache uses the selected data drive. The program installation folder is selected separately in the installer.

**Automatic updates** check official BYlbyshik/AURA GitHub releases and verify the asset hash. Windows downloads in the background and applies a ready update on exit, or through **Restart and update**. Portable builds replace their original executable after exit. Android downloads automatically on an unmetered network; installation requires its normal system confirmation and the APK must match AURA’s package and signing certificate. Turn automatic updates off in Settings to prevent background checks. Offline playback never depends on update availability.

## Build from source

Requirements: Windows, Node.js 22+, Python 3, Java 21 and PowerShell. Internet access is needed to fetch dependencies and build tools on the first build. Playback works offline afterward.

```powershell
npm.cmd ci --no-audit --no-fund
python tools/create-assets.py
npm.cmd test
.\tools\build-windows.ps1
.\tools\build-android.ps1
```

The Android build uses SDK 36, Build Tools 36.0.0, Gradle 8.14.3 and AGP 8.13.2. Build caches are kept under `.build-cache`. The Android version and APK filename follow `package.json`; the numeric version code is derived from its three version parts. Restore the existing `.build-cache/signing` key and password when maintaining an installed app. A new fork can explicitly run `build-android.ps1 -CreateSigningKey` once to create its own signing identity. Back the key up privately and reuse it for future updates. Never commit signing keys or their passwords.

```powershell
npm.cmd run verify:ui
npm.cmd run verify:languages
node tools/verify-experience.cjs
node tools/verify-android-ui.cjs
node tools/verify-package.cjs
python tools/package-release.py
```

Tests cover actual desktop playback, DSP, embedded artwork, metadata, temporary opening, playlist editing, pack tampering, cross-platform pack exchange, ZIP64 with over 2,000 synthetic entries and an over-8-MiB manifest, smart replacement, duration filters, artwork repair and language persistence. Android JVM tests cover storage and matching mathematics; lint, APK signatures and 16 KiB native alignment are checked during packaging. The Android widget and playback have not yet been verified on a physical device. Mobile screenshots are desktop-rendered responsive layout checks, not device captures.

## Project layout

```text
desktop/       Electron app, SQLite library, workers and local server
ui/            Shared interface and visualisation
android/       Native playback, local storage, file handling and widget
tests/         Desktop storage, transfer and smart-import tests
tools/         Build, synthetic fixtures and release verification
docs/          Format specification and fixture screenshots
licenses/      Third-party notices and licence texts
```

## Contributing and licence

See [CONTRIBUTING.md](CONTRIBUTING.md). AURA's application source is licensed under [GPL-3.0-or-later](LICENSE). Runtime components retain their own licences; see [THIRD_PARTY.md](THIRD_PARTY.md). No commercial recordings or personal library data are included in this repository.

---

### 🍪 Buy me some cookies

If you enjoy AURA, you can buy me some cookies. Thank you for your support!

| Method | Address |
| --- | --- |
| Bitcoin (BTC) | `bc1qm43lfll2fm088jhnnaa37p48zxxc5dvuakzteu` |


---

## 🥔 [Bulba Launcher](https://github.com/BYlbyshik/Bulba-Launcher)

**[Download for Windows](https://github.com/BYlbyshik/Bulba-Launcher/releases/latest/download/Bulba-Launcher.exe) · [Download for Android](https://github.com/BYlbyshik/Bulba-Launcher/releases/latest/download/Bulba-Launcher.apk)**

Browse, install and update BYlbyshik apps from one catalog. Each app also remains available on its own release page.
