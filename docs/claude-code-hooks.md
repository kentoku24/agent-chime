# Claude Code hooks → agent-chime (macOS) (draft)

This document shows how to wire Claude Code hooks to `agent-chime` so sounds play on key events.

> Claude Code hook docs:
> - https://code.claude.com/docs/en/hooks-guide
> - https://code.claude.com/docs/en/hooks

## Prereqs
- `agent-chime` installed and on your PATH
- You have configured sounds for events:
  - `task_done`
  - `need_user_approval`
  - `error`

Example:
- `agent-chime fetch <musicbox-url-or-id>`
- `agent-chime set --event task_done --sound musicbox:123`

## Settings location
User-wide hooks live in:
- `~/.claude/settings.json`

Project hooks live in:
- `<project>/.claude/settings.json`

## Recommended hook mapping (starting point)

Add the following to your `settings.json`.

```jsonc
{
  "hooks": {
    "PermissionRequest": [
      {
        "matcher": "*",
        "hooks": [
          {
            "type": "command",
            "command": "agent-chime play --event need_user_approval"
          }
        ]
      }
    ],

    "TaskCompleted": [
      {
        "matcher": "*",
        "hooks": [
          {
            "type": "command",
            "command": "agent-chime play --event task_done"
          }
        ]
      }
    ],

    "PostToolUseFailure": [
      {
        "matcher": "*",
        "hooks": [
          {
            "type": "command",
            "command": "agent-chime play --event error"
          }
        ]
      }
    ]
  }
}
```

### Notes
- `PermissionRequest` should fire when Claude Code shows a permission dialog.
- `TaskCompleted` fires when a task is marked completed. If you prefer a chime after every response, consider using the `Stop` event instead.
- If your hooks do not seem to fire immediately after editing settings, open the `/hooks` menu inside Claude Code to review/enable changes (Claude Code uses this to prevent malicious edits).

## Debugging
- Run `agent-chime doctor` to verify playback backend detection.
- Temporarily replace the command with something obvious, e.g. `say "ding"` (macOS) to verify the hook is firing.
- Use `agent-chime play --event task_done --verbose` to confirm resolution and paths.
