# agent-chime config spec (draft)

## Locations
- Config (proposed):
  - macOS/Linux: `~/.config/agent-chime/config.json`
  - Windows: `%APPDATA%\\agent-chime\\config.json` (TBD)
- Cache (proposed):
  - macOS/Linux: `~/.cache/agent-chime/musicbox/`

## JSON structure (proposed)

```jsonc
{
  "version": 1,
  "volume": 0.8,
  "events": {
    "task_done": { "sound": "musicbox:123" },
    "need_user_approval": { "sound": "~/Music/sfx/pling.mp3" },
    "error": { "sound": "musicbox:999" }
  },
  "musicbox": {
    "enabled": true,
    "rateLimitMs": 1500,
    "userAgent": "agent-chime/0.x (+https://github.com/kentoku24/agent-chime)",
    "cacheDir": "~/.cache/agent-chime/musicbox"
  },
  "run": {
    "approvalRegex": [
      "(?i)approve|approval|permission",
      "(?i)continue\?"
    ]
  }
}
```

### Fields
- `version` (number): config schema version.
- `volume` (0..1): output volume (if backend supports; otherwise best-effort).
- `events` (object): event map.
  - `events.<event>.sound` (string): sound reference.
    - `musicbox:<id>` for cached remote sounds
    - filesystem path (absolute or `~`)
- `musicbox.enabled` (bool): allow fetch from Pokémon Music Box.
- `musicbox.rateLimitMs` (number): minimum delay between requests.
- `musicbox.userAgent` (string): explicit UA for transparency.
- `musicbox.cacheDir` (string): override cache dir.
- `run.approvalRegex` (string[]): regex patterns for detecting approval prompts in wrapper mode.

## Events
- `task_done`
- `need_user_approval`
- `error`

(Allow custom event names, but these are the defaults.)
