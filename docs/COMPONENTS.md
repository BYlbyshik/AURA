# Optional Windows components

AURA remains an offline player. Optional components download only when you choose **Settings → Components → Download**. AURA verifies the SHA-256 of both the archive and each extracted file before running anything. Progress updates existing controls; Cancel removes partial downloads. Binaries live in the selected data location under `components/` and move with the library. They are distributed as separate ZIP assets of release 0.3.10, outside Setup and Portable.

## Telegram Bot API

1. Connect your BotFather bot token in AURA and pair the owner using the one-time code.
2. Without API ID / API Hash, the token alone is sufficient: **20 MB mode** receives files up to 20 MB and sends files up to 50 MB.
3. Obtain your own **API ID** and **API Hash** at [my.telegram.org/apps](https://my.telegram.org/apps), following [Telegram’s instructions](https://core.telegram.org/api/obtaining_api_id).
4. Open **20 MB or 2000 MB → API ID and API Hash — optional** and choose **Save and enable 2000 MB**. AURA downloads the verified component if needed and activates the local API. If you save keys before connecting the token, they are applied when you connect the bot.

Choose **Remove API Hash and use 20 MB** to return to the cloud and erase these optional credentials. The bot token and paired owner remain intact. Credentials are only erased after a successful local logout. A failed component download leaves the existing cloud bot running.

The local process is started and stopped by AURA. A successful start is remembered for the next launch. It listens only on `127.0.0.1`, on an automatically selected port, and its bot-ID filter accepts only the configured bot. No public port or reverse proxy is needed. AURA and the computer must remain running with internet access for the bot to work; offline playback does not need it.

[Telegram’s local Bot API](https://core.telegram.org/bots/api#using-a-local-bot-api-server) removes the cloud API’s 20 MB download limit. Sending files to Telegram still supports **up to 2000 MB per file**, subject to Telegram account/service constraints. It does not make Telegram an unlimited file transport. Inbound imports remain subject to available disk space and AURA’s configured import filters. The bot uses existing local files instead of uploading large files through a second HTTP stream.

Owner authentication remains mandatory. Only the paired private Telegram user can browse, listen, download, upload or control playback. Reset owner in AURA to revoke access. Tokens and API credentials use Windows protected storage under the small control profile (`AppData/Roaming/AURA/integrations`); they are never included in AURA Packs or library-server exports. Native server account state also stays there. Large native download files and temporary data use the selected library drive’s cache. Only canonical paths inside that managed cache can be imported from `getFile`.

AURA calls Telegram `logOut` before switching servers and retains the paired owner. **Returning to the cloud can take up to 10 minutes** under Telegram’s server-migration rules. Stopping the local process stops bot access; AURA does not silently send requests through the cloud. Return to cloud explicitly before changing the bot token.

## FFmpeg

FFmpeg adds playback decoding for formats the Windows web player cannot open directly, acoustic duplicate matching and compatible MP3 previews for Telegram. Normal supported playback and exact-byte duplicate detection work without downloading it. The verified decoder from an older AURA installation is retained when upgrading, so existing offline capabilities stay available. Original audio bytes are never changed.

## Building the downloadable components

The release includes the component ZIPs and checksums; no third-party prebuilt Telegram executable is used.

On Windows x64, install CMake and MSYS2 UCRT64 packages `mingw-w64-ucrt-x86_64-gcc`, `mingw-w64-ucrt-x86_64-openssl`, `mingw-w64-ucrt-x86_64-zlib`, `mingw-w64-ucrt-x86_64-ninja` and `mingw-w64-ucrt-x86_64-gperf`. Install the application’s locked npm dependencies first. Run:

```powershell
powershell -File tools/build-bot-api.ps1
npm run build:windows
```

The script pins the official Telegram Bot API source commit and its TDLib submodule, builds Release with static OpenSSL/zlib/GCC runtimes, and packages the native executable plus winpthreads and their licences. `tools/package-components.py` recreates ZIPs and the pinned component catalog. Because compiler/dependency versions can affect output bytes, rebuild and publish the catalog and packages together. FFmpeg is the unchanged 6.1.1 GPL build supplied by the locked ffmpeg-static dependency; its exact build and source notices are included.

`tools/build-setup-ui.cjs` wraps electron-builder’s NSIS payload in the AURA installer. The public Setup validates its embedded core before installation, supports `/S /D=<folder with spaces>` for automatic updates, and uses the same user-level installation and file associations as previous versions. The application source archive includes the installer sources and build tools. Windows executables are currently unsigned.
