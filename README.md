# agent-chime

Custom chimes / sound cues for agent tools (Codex, Claude Code) on desktop and CLI.

## What it is
`agent-chime` lets you:
- download (and cache) a sound from Pokémon Music Box
- assign sounds to events like `task_done` or `need_user_approval`
- play them locally
- optionally run Codex/Claude Code through a wrapper that plays sounds when certain events occur

See: `docs/requirements.md` for the current requirements draft.

## Status
Early draft.

## Quickstart (macOS, CLI + Claude Code hooks)

1) Install (dev for now):

```bash
git clone https://github.com/kentoku24/agent-chime
cd agent-chime
npm i
npm link
```

2) Map an event to a local sound file:

```bash
agent-chime set --event task_done --sound ~/Music/ding.wav
agent-chime play --event task_done --verbose
```

3) Wire Claude Code hooks:

See: `docs/claude-code-hooks.md`

## License
MIT
