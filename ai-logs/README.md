# ai-logs

Authentic records of AI-assisted work. Raw is fine. **Redact** API keys, `.env` values, passwords, and real personal data.

## Layout

| Folder | Use |
| --- | --- |
| `planning/` | Discovery, architecture, phase plans |
| `implementation/` | Feature work |
| `testing/` | QA runs with actual command output |
| `review/` | Independent review notes |
| `debugging/` | Incident notes |

## Rules

- Prefer native exported transcripts when available.
- If writing a manual log, label it **manual contemporaneous log** (not a native export).
- Never fabricate prompts, tool calls, test results, or agent identities.
- Do not log secrets.

Native Cursor transcripts for this workspace, if retained by the tool, live outside this folder; copy redacted excerpts here when a phase completes.
