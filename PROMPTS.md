# PROMPTS.md

Reusable prompts for this repository. Fill in `{placeholders}` before use. Always require the agent to read `AGENTS.md` first.

## Repository understanding

```text
Read AGENTS.md, GOALS.md, PLANS.md, and docs/phases/phase-XX-context.md.
Verify the repo on disk (do not trust the context file blindly).
Summarize: current phase, what exists, what is unfinished, and the next approved task.
Do not start a new phase.
```

## Research

```text
Research {topic} using official docs first.
Record URL, title, access date, and technical conclusion.
Label facts vs assumptions. Do not invent API features or prices.
Write findings into docs/research/ and add the source to REFERENCES.md.
```

## Architecture planning

```text
Propose the smallest architecture that satisfies the assignment PDF for {Part B|Part C}.
Include components, data flow, schema, endpoints, security boundaries, and trade-offs.
Do not add Redis, vector DBs, or extra frontends unless justified by a measured need.
Wait for human approval before creating application code.
```

## Feature implementation

```text
Implement only: {task_id} — {one-sentence goal}.
Files expected: {list}.
Preserve baseline.py behavior. Do not expand scope.
Add tests alongside the change. Follow AGENTS.md.
Stop when this task is done; do not start the next phase.
```

## QA

```text
Role: QA Engineer.
Requirement: {requirement}.
Run: {exact commands}.
Record actual stdout/stderr, pass/fail vs acceptance criteria, and remaining limitations.
Do not mark pass without executing the command.
```

## Code review

```text
Role: Code Reviewer. Do not rubber-stamp the developer.
Inspect the git diff for bugs, security, query safety, error handling, scope creep, and secrets.
List findings as blocking / non-blocking. Do not silently rewrite large files.
```

## Bug fixing

```text
Reproduce {bug} with a failing test or recorded command.
Fix the smallest change. Re-run the same test. Update the build log.
Do not refactor unrelated code.
```

## Documentation updates

```text
Behavior changed in {files}.
Update README / ARCHITECTURE / API / DATABASE / phase context as needed.
Keep AI_NOTES.md unchanged unless a genuine AI error or human override occurred.
```

## Phase completion

```text
Check Definition of Done in AGENTS.md for Phase {N}.
Produce a handoff: implemented, files changed, tests run, actual results, limitations, next approval needed.
STOP. Do not start Phase {N+1}.
```
