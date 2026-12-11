# AURA Pack v1

Extension: `.aurapack`. MIME: `application/x-aurapack`. A UTF-8 ZIP container. Entries are exactly `manifest.json` and one `audio/<sha256>.<extension>` per unique track. Windows exports DEFLATE entries at level 1 for compatibility with Android/Java ZipInputStream. No lossy audio transcoding occurs.

```json
{
  "format": "aura-pack",
  "version": 1,
  "title": "Collection title",
  "created": 1797010000000,
  "tracks": [{
    "id": "64 lowercase SHA-256 hex characters",
    "file": "audio/<id>.flac",
    "ext": "flac",
    "size": 123456,
    "title": "Title", "artist": "Artist", "album": "Album", "genre": "Ambient",
    "year": 2026, "duration": 120.5, "sampleRate": 96000, "bitDepth": 24,
    "channels": 2, "bitrate": 1200000,
    "favorite": false, "plays": 0, "added": 1797010000000, "lastPlayed": 0,
    "note": "Optional application note",
    "cover": "data:image/jpeg;base64,...",
    "source": "https://archive.org/details/identifier",
    "license": "https://creativecommons.org/licenses/by/4.0/",
    "onlineLink": "aura://archive/identifier?file=track.flac"
  }],
  "playlists": [{
    "id": "sender-local-uuid",
    "title": "Playlist title", "description": "Description",
    "trackIds": ["track-sha256"], "created": 1797010000000
  }]
}
```

The displayed placeholder hashes above are illustrative, not valid importable tracks. Times are Unix milliseconds, duration seconds, bitrate bits/second. Playlist order is significant. Local playlist UUIDs are regenerated on receipt; tracks deduplicate by content hash. Existing recipient metadata is preserved when a matching recording is already present.

Limits: 2 GiB archive and actual expanded content; 512 MiB/track; 2000 tracks; 2000 playlists; 20000 references/playlist; 8 MiB manifest; base64 cover under 1.5 million characters; title/artist/album/genre under 500 characters, note under 5000. JPEG/PNG/WebP data URLs only. Manifest first is recommended but not required. No directories, traversal components, encrypted entries, extra files or duplicate entry names are accepted. Each declared file must exactly match its hash, extension/path and byte size. Playlist references must point into the same pack.

Validation/extraction happens in a staging directory. Metadata is committed only after all tracks and lists validate. Staging content is removed after failure. SHA-256 protects byte integrity; it is not an author signature.

`aura://archive/<identifier>` opens a public album; optional `file` is URL-encoded and highlights a particular recording. The sender does not embed download commands or credentials. Opening asks before network access. `aura://library?url=<LAN server>&token=<key>` fills the connection form; it never downloads automatically. Library links contain the server key and are not written into music packages.
