# agent-chime — Requirements (draft)

## Target
Codex / Claude Code desktop app and/or CLI.

## Goal
Play custom sound effects when agent-related events occur (e.g. task completion or user approval request).

Sound source: https://soundlibrary.pokemon.co.jp/musicbox

## User stories
1. As a user, I can assign a sound to `task_done` and have it play when my agent finishes a run.
2. As a user, I can assign a sound to `need_user_approval` and have it play when the agent asks for permission.
3. As a user, I can choose sounds from Pokémon Music Box by ID/URL/keyword, and the tool downloads + caches them.
4. As a user, I can test playback from the CLI.

## MVP scope
### CLI
- `agent-chime list`
  - lists available local cached sounds
  - (optional) lists discoverable Pokémon Music Box entries
- `agent-chime fetch <id|url|keyword>`
  - downloads the chosen sound into a cache directory
  - avoids re-downloading when already cached
- `agent-chime set --event <event> --sound <sound-id|path>`
  - stores event→sound mapping
- `agent-chime play --event <event>`
- `agent-chime play --sound <sound-id|path>`

### Config
- Location: `~/.config/agent-chime/config.json` (or OS-appropriate equivalent)
- Cache: `~/.cache/agent-chime/musicbox/`
- Fields:
  - event→sound mapping
  - volume
  - output device (optional)

### Events
Initial event names:
- `task_done`
- `need_user_approval`
- `error`

### Event detection / integration (phased)
#### Phase 1 (recommended): wrapper mode
Provide a wrapper that runs a command and plays a sound based on observed behavior.
Examples:
- `agent-chime run -- codex ...`
- `agent-chime run -- claude ...`

Possible detection signals:
- process exit code
- specific stdout/stderr patterns
- elapsed time thresholds

#### Phase 2: log watching
Watch a known logfile or structured JSONL events (if the tool supports it).

#### Phase 3: native hooks/plugins
If Codex/Claude Code provide hooks, integrate directly.

## Non-functional requirements
- Simple install/uninstall.
  - Install should be 1–2 commands (e.g. `npm i -g agent-chime` or a single-binary install script).
  - Uninstall should be obvious and fully reversible.
  - Provide a documented way to remove configuration and cached assets.
- Transparency / explainability.
  - The CLI must clearly show what it is doing (e.g. what URL is being fetched, where files are saved, which sound is mapped to which event), with a `--verbose` mode for full detail.
  - Avoid hidden network access; any fetch should be explicit and logged.
- Respect the sound library’s terms and robots constraints.
- Rate-limit requests and cache aggressively.
- Avoid shipping copyrighted audio in the repo; only download on user request.
- Cross-platform playback strategy (start with macOS; extend to Windows/Linux).

## Open questions
- How to reliably enumerate sounds from Pokémon Music Box (IDs? page structure?)
- Best playback backend per OS (macOS: `afplay`, Windows: PowerShell / winmm, Linux: `paplay`/`aplay`)
- How to detect "need user approval" events in Codex/Claude Code (hooks vs output parsing)
