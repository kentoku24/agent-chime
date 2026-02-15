# agent-chime CLI spec (draft)

> Goal: simple install/uninstall, transparent behavior, and predictable CLI.

## Global
- `--help` show help
- `--version`
- `--json` output machine-readable results when reasonable
- `--verbose` show detailed steps (network URLs, file paths, cache hits, playback backend)
- `--quiet` only essential output (errors + final result)

Exit codes (proposed):
- `0` success
- `1` generic failure
- `2` invalid usage / invalid config
- `3` network/fetch error
- `4` playback error

## Commands

### `agent-chime doctor`
Print detected environment:
- OS, audio backend availability (macOS: `afplay`, linux: `paplay`/`aplay`, windows TBD)
- config path and whether it is readable
- cache path and free space (optional)

### `agent-chime config path`
Print the config file location.

### `agent-chime config show`
Print effective config (with resolved paths).
- default: redacts any tokens if ever added in the future

### `agent-chime config edit`
Open config in `$EDITOR` (fallback to `vi`).

### `agent-chime list`
List sounds.
- `--local` only cached/local sounds
- `--remote` attempt to show Pokémon Music Box entries (best-effort; depends on site structure)

### `agent-chime fetch <id|url|query>`
Fetch and cache a sound.
- logs:
  - input resolution result (id/url/query)
  - chosen download URL
  - destination path
  - cache hit/miss
- options:
  - `--force` re-download even if cached

### `agent-chime set --event <event> --sound <soundRef>`
Map an event to a sound.
- `soundRef` can be:
  - a cached sound id
  - a local file path

### `agent-chime play --event <event>`
Play the mapped sound.

### `agent-chime play --sound <soundRef>`
Play a specific sound.

### `agent-chime clear-cache`
Remove cached downloads.
- `--all` delete everything
- `--sound <id>` delete a single entry
- always prints what will be deleted; supports a `--yes` non-interactive mode

### `agent-chime uninstall`
A helper that prints exact steps to fully remove:
- how to uninstall the binary/package
- where to remove config
- where to remove cache

> Note: the actual uninstall mechanism depends on install method (npm vs standalone).

### `agent-chime run -- <command...>` (Phase 1 integration)
Run a wrapped command and emit chimes based on observed behavior.

Signals (MVP):
- `task_done`: wrapped command exits `0`
- `error`: wrapped command exits non-zero

Optional signals (best-effort, tool-specific heuristics):
- `need_user_approval`: detect known prompt strings on stdout/stderr (configurable regex list)

Options:
- `--done-event task_done` override mapping
- `--error-event error`
- `--approval-event need_user_approval`
- `--approval-regex <regex>` (repeatable)
- `--no-chime` (still logs detections)
