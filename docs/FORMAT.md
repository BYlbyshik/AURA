# AURA Pack v1

Extension: `.aurapack`. MIME: `application/x-aurapack`. A UTF-8 ZIP/ZIP64 container. Entries are exactly `manifest.json` and one `audio/<sha256>.<extension>` per unique track. Windows exports ZIP64 with DEFLATE entries at level 1. Android supports ZIP64 input and emits ZIP64 structures automatically when required. No lossy audio transcoding occurs.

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
    "coverLarge": "data:image/jpeg;base64,...",
    "source": "Local import",
    "license": ""
  }],
  "playlists": [{
    "id": "sender-local-uuid",
    "title": "Playlist title", "description": "Description",
    "trackIds": ["track-sha256"], "created": 1797010000000
  }]
}
```

The displayed placeholder hashes above are illustrative, not valid importable tracks. Times are Unix milliseconds, duration seconds, bitrate bits/second. Playlist order is significant. Local playlist UUIDs are regenerated on receipt; tracks deduplicate by content hash. Existing recipient metadata is preserved when a matching recording is already present.

AURA 0.3 has no fixed package-size, track-count, playlist-reference or manifest-size quota. Numeric representation, available memory, free storage and messenger limits still apply. Application text fields retain their editor validation; cached cover images may be resized. Older AURA versions can reject packages exceeding their former quotas.

JPEG/PNG/WebP data URLs are accepted for covers. `cover` contains the list thumbnail and optional `coverLarge` contains the full-screen image; both are embedded bytes associated with the track `id`. Older readers ignore `coverLarge` and still receive the thumbnail. No external image path or server is required after import. Manifest first is recommended but not required. No directories, traversal components, encrypted entries, extra files or duplicate entry names are accepted. Each declared audio file must exactly match its hash, extension/path and byte size. Playlist references must point into the same pack. Receiver import preferences can exclude tracks by duration or format; their references are removed from imported playlists. Existing recordings are preserved.

Validation/extraction happens in a staging directory. Metadata is committed only after all tracks and lists validate. Staging content is removed after failure. SHA-256 protects byte integrity; it is not an author signature.

`aura://library?url=<LAN server>` fills the connection form; it never downloads automatically. No access key is needed for the explicitly enabled local server. Legacy links can still supply an existing server token automatically. Library links are not written into music packages. No online music catalogue or archive links are provided.
