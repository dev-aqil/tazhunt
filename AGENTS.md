# TazHunt project instructions

All contributors and coding agents (Codex, Antigravity, OpenCode, Kiro and others) follow these repository rules. Use GitHub Flow with lightweight BMAD-style planning, implementation and verification. Keep the process proportional to the five-hour hackathon.

## 1. Understand the task

- Read the root context.md, if present, the README, relevant code and the assigned GitHub issue before implementing.
- Treat GitHub issues as the work tracker. Each issue should state the outcome, acceptance criteria, dependencies and one responsible teammate.
- Check existing issues and PRs before creating overlapping work. Confirm the assigned issue and scope with the teammate if unclear.
- For a substantive change, outline the implementation, affected files, shared interfaces and verification steps before editing. Clarify material ambiguities. Keep small changes simple.

## 2. Branch and synchronize

- Start each session with git status and git fetch origin. Check the current branch, remote changes and relevant open PRs.
- Create one feature or fix branch per issue from the latest origin/main, for example feat/12-event-discovery or fix/15-event-filter. Never implement feature work directly on main.
- Preserve existing local work. Do not reset, discard or overwrite a teammate's changes. Use separate branches or worktrees when working concurrently.
- Fetch origin again before starting a new implementation phase, integrating shared interfaces, and opening or updating a PR. If GitHub reports a newly merged dependency or the base has advanced, review the changes and merge origin/main into the issue branch when relevant. Resolve conflicts deliberately and run the affected checks again.
- Never force-push shared branches. If conflicts concern another teammate's interface or change the agreed scope, coordinate through the corresponding issue or PR.

## 3. Implement and verify

- Keep changes focused on the issue. Reuse existing components, data contracts and project conventions. Coordinate changes to shared schemas, routes and interfaces before implementing them.
- Keep context.md current when the team agrees on a product or architectural change. Clearly distinguish confirmed decisions from proposals.
- Use real data where available. Label demo or mock data accurately. Never commit credentials, API tokens or private configuration.
- Run the relevant build, lint, type checks, tests and functional checks available in the repository. Verify the requested acceptance criteria through the normal user flow. Report any failed or unavailable checks honestly.
- Review the diff for correctness, scope, security, regressions and integration conflicts before committing. Use clear commit messages.

## 4. Pull request and handoff

- Push the issue branch and open a PR against main. Include a concise summary, acceptance criteria, verification results, known limitations and any integration dependencies. Link the issue with Closes #<number> when the PR completes it.
- Request review from a teammate. Address feedback on the same branch and rerun affected checks.
- Merge only after teammate approval and relevant checks pass. The issue closes when its completing PR merges. Direct changes to main require explicit project-owner direction.
- After a PR merges, notify the team through the agreed coordination channel or GitHub issue/PR, especially if it changes a shared contract. Other agents should fetch and incorporate the change when they next work on dependent features.
- Keep GitHub issue and PR status accurate. Report blockers, dependencies and completed work so others can coordinate without duplicate implementation.

