# AURA user guide

AURA plays a local music collection on Windows x64 and Android 8 or later. You can listen offline without a subscription or account. The online catalog has been removed.

## Install or update

- **Windows Setup** lets you choose the program folder, creates shortcuts and registers audio formats. Choose the default player in Windows Settings. **Portable** runs directly from the executable. Both editions keep the library in `%APPDATA%/AURA` by default.
- **Android** supports arm64-v8a, armeabi-v7a and x86_64. Download the [Android 0.3.12 APK](https://github.com/BYlbyshik/AURA/releases/download/v0.3.12/AURA-0.3.12-Android.apk). It uses the same signing key as 0.3.5. Install it over the existing app to preserve your collection. The 0.3.2 update also fixed the sharing tab. You can add the playback widget from your home screen's widget picker. It shows the artwork, artist, title and playback controls.
- **Updating Windows 0.3.4 or 0.3.5** requires a one-time manual installation of [Setup or Portable from 0.3.11](https://github.com/BYlbyshik/AURA/releases/tag/v0.3.11). Those versions cannot reliably install the updater fix themselves.
- **Subsequent updates** use verified GitHub release downloads. Windows applies a ready update when you exit. Android asks you to confirm installation. Since 0.3.3, the download card stays in place while the bar and counter update.

Initial setup offers Russian, Belarusian, Ukrainian, English, German and French. The Android release checks cover compilation, JVM tests, lint, signing and native library alignment. The original test report leaves physical phone testing open.

## Build a collection

When opening audio from a file manager or messenger, choose **Listen only** or **Save to library**. AURA leaves the source files in place and preserves their contents.

1. Choose import filters in Settings. The initial minimum duration is 30 seconds. You can exclude tracks with unknown duration or import only lossless files. Use the short recordings filter to review items before deleting them.
2. Import your folders. AURA reads embedded artwork, genres, styles and track details. It also checks nearby JPG, PNG and WebP files. For tracks already in the library, choose **Settings → Load artwork from folder** and select the original folder. This action imports artwork only.
3. Use **Shuffle / Sort** to order by author, album or book, chapter number or title. Choose the direction and AURA remembers it. Chapters 2, 10 and 184 sort numerically.
4. Open **Create pack** to enter selection mode. The normal library hides selection controls.

AURA stores manual edits in its own library. Compact storage, background tag processing, separate artwork storage and incremental list rendering reduce work at startup. The interface includes larger controls, immediate feedback, the My Wave view, a new icon and color effects.

### Duplicate handling

AURA uses SHA-256 to skip identical files. It compares audio excerpts to identify recordings encoded in different formats. When it selects a preferred copy, it keeps playlists, favorites, notes and manual edits. The previous file stays in the `media` folder. Short clips, alternative editions and remasters may remain separate.

Quality estimates use codec and file properties. Converting MP3 to FLAC or AAC cannot recover lost detail. Imports from `.aurapack` use exact file comparison to preserve the sender's playlist structure.

## Listen and adjust the sound

Playback controls include a ten-band equalizer, preamp, profiles, speed, repeat, queue and sleep timer. The equalizer bands and focus outlines have been corrected. The spectrum display has more room, and the circular spectrum scales high peaks to fit the frame.

Select **Music reactive** or **Ambient** in Settings. Windows can use the live spectrum. On Android the reactive option requests permission to analyze AURA's own audio session. The ambient option works without this permission.

Supported formats depend on the decoder and include MP3, FLAC, AAC/M4A, WAV, ALAC, Ogg, Opus, AIFF, APE, WavPack and DSD containers. This version makes no claim of bit-perfect playback, exclusive WASAPI, gapless transitions, crossfade or native DSD output.

## Share tracks and playlists

Share either an original file or an [AURA Pack](FORMAT.md). A pack includes audio, artwork, notes and playlists. Embedded artwork follows each track ID through pack and server transfers, so recipients do not need an external JPG. The format supports ZIP64 with no fixed pack size or track count. Memory, free space and the receiving messenger determine practical limits. Import filters apply to packs and remove excluded entries from playlists.

The Windows library server starts disabled. When enabled for the local network it provides read-only access. Connect with a single address without a key. Supported addresses include HTTP or HTTPS domains, IPv4, IPv6 and VPN addresses. External access has a separate switch. A comparison shows existing and missing tracks. Progress indicators cover connection, download and saving. Only missing files transfer and downloaded music plays offline.

## Connect a private Telegram bot

1. Keep AURA running on a Windows PC with internet access. You do not need an incoming port.
2. Paste your BotFather token in Settings. AURA displays an eight-digit code. Send it to the bot in a private conversation within ten minutes.
3. Only the paired account has access. Group chats and other users cannot browse your collection. Ownership persists after restart. Resetting ownership in AURA revokes access and invalidates earlier buttons.

The bot can search your library, albums, books, playlists and favorites. It shows artwork and track controls, downloads originals and controls playback on the PC. Audio and packs you send go through the regular import filters and duplicate checks. AURA creates a compatible MP3 copy for Telegram when needed and retains the original.

In 0.3.11 a token alone enables cloud mode, with 20 MB inbound and 50 MB outbound transfers. To receive larger files and send up to 2,000 MB per file, use **Settings → Components** and your own API ID and API hash from [Telegram](https://my.telegram.org/apps). AURA can prepare the local Bot API automatically and keep the paired owner when switching modes. The operating system protects the token and API hash. Library exports omit both. See [Components](COMPONENTS.md).

## Manage or clear storage

Windows lets you inspect used and available space, choose a data directory and migrate the library with file checks. The installer controls the program directory separately. Upgrading from 0.1 keeps a backup of the original `library.json`.

**Export your library before uninstalling AURA on Android.** Uninstalling removes private application data.

**Clear AURA storage** removes local music copies, playlists, cache and history after three confirmations. Type `AURA` for the final confirmation. External source files, downloaded packs, language and settings remain. The server stops.

## Build and maintain

Install Node.js 22 or newer, Python 3, Java 21 and PowerShell. The initial tool download needs internet access. Run from the repository root.

```powershell
npm.cmd ci --no-audit --no-fund
python tools/create-assets.py
npm.cmd test
.\tools\build-windows.ps1
.\tools\build-android.ps1
npm.cmd run verify:ui
```

Keep a separate, private backup of `.build-cache/signing`. Future APK updates require the original key. The signing directory is excluded from Git and source archives.

[Project overview](../README.md) · [Components and licenses](../THIRD_PARTY.md) · [Support the developer](../README.md#-buy-me-some-cookies)
