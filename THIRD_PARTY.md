# Third-party components

AURA's own source is provided under GNU GPL version 3 (see LICENSE).

## Windows

- Electron 45.7.0 — MIT; Chromium, Node.js and dependencies retain their respective licences. The runtime includes LICENSE and LICENSES.chromium.html; copies are provided in licenses/.
- music-metadata 13.3.0 — MIT. https://github.com/Borewit/music-metadata
- yauzl 3.4.0 — MIT. https://github.com/thejoshwolfe/yauzl
- yazl 3.3.1 — MIT. https://github.com/thejoshwolfe/yazl
- ffmpeg-static 5.3.0 — GPL-3.0-or-later wrapper/distribution. https://github.com/eugeneware/ffmpeg-static
- Optional downloadable ffmpeg.exe: FFmpeg 6.1.1 essentials build by Gyan, GPLv3. The executable runs as a separate decoding process; original audio files are never modified. The complete upstream build configuration and source revision are in licenses/FFmpeg-build-and-source.txt, and the licence is in licenses/FFmpeg-GPLv3.txt. Upstream binary/source distribution: https://www.gyan.dev/ffmpeg/builds/ ; exact FFmpeg source: https://github.com/FFmpeg/FFmpeg/commit/e38092ef93 ; static binary packaging/build project: https://github.com/eugeneware/ffmpeg-static . Build dependencies and their licences are listed in the upstream build README. These licences apply independently of AURA's source licence.

- Optional Telegram Bot API 10.5, built from official tdlib/telegram-bot-api commit `5df614c91dab8662cfbb24a501ec89949fdcfebb` and TDLib commit `f10611ee1f03f91ddae8185483a1ccfd3d664668` — Boost Software License 1.0. OpenSSL (Apache 2.0), zlib (zlib licence), winpthreads (permissive notices) and static GCC runtimes (GPL with GCC Runtime Library Exception) retain their licences; copies are in licenses/ and the downloadable component. Source and build instructions: [Components](docs/COMPONENTS.md).

## Android

- LibVLC Android 3.6.5 — LGPL-2.1. JNI/native libraries are bundled unmodified as separate shared libraries. Source and build instructions: https://code.videolan.org/videolan/libvlcjni and the matching 3.6.5 release at https://code.videolan.org/videolan/vlc-android . Artifact: https://repo.maven.apache.org/maven2/org/videolan/android/libvlc-all/3.6.5/ . LGPL text is included in licenses/LibVLC-LGPL-2.1.txt. AndroidX and Kotlin runtime transitive dependencies retain their Apache-2.0 licences.
- org.json 20250517 and JUnit 4.13.2 are build/test-only dependencies, not replacements for the Android platform JSON library.

## Music and design

No commercial recordings, stock photos, remote fonts or third-party artwork are bundled. Verification audio consists of locally generated short sine-wave fixtures. AURA does not include an online music catalogue or download commercial music.

For redistribution, preserve this file, the bundled component notices and licences, and the exact corresponding source/build materials required by their respective licences. AURA's complete application source and reproducible application build instructions are included in the companion source archive.
