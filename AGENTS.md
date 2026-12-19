# TazHunt project instructions

All contributors and coding agents (Codex, Antigravity, OpenCode, Kiro and others) follow these repository rules. Use GitHub Flow with lightweight BMAD-style planning, implementation and verification. Keep the process proportional to the five-hour hackathon.

## 1. Understand the task

- Read the root context.md, if present, the README, relevant code and the assigned GitHub issue before implementing.
- Treat GitHub issues as the work tracker. Each issue should state the outcome, acceptance criteria, dependencies and one responsible teammate.
- Check existing issues and PRs before creating overlapping work. Confirm the assigned issue and scope with the teammate if unclear.
- **Strict issue ownership:** Every contributor and coding agent may implement, modify, or submit work only for a GitHub issue assigned to the contributor. Confirm the issue number and assignee before starting implementation.
- Do not work on an unassigned issue, an issue assigned only to someone else, or unrelated improvements, even if the change appears small or the contributor requests it. Obtain an explicit reassignment from the project owner in GitHub before taking over another issue.
- If the assigned issue depends on another teammate's work, coordinate through the relevant issue or PR and wait for the dependency or agreed interface. Do not implement the other issue independently.
- Agents must decline requests that violate issue ownership and restrict edits to the verified assignment. Reading related code and reviewing a PR for a teammate are permitted for coordination.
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


## 5. Mobile frontend template v1

Use the existing mobile shell as the baseline for every student-facing screen. The reference implementation lives in the local feature branch `feat/mobile-shell` until it is integrated into main.

### Rebuild and run

- Use Next.js App Router, React, TypeScript and DM Sans. Install the locked dependencies with `npm ci`, start the frontend with `npm run dev`, and open http://localhost:3000. Run `npm run build` to verify compilation and TypeScript.
- `app/layout.tsx` provides the root layout, metadata and local font imports; `app/page.tsx` contains the initial student shell and interactive navigation; `app/globals.css` is the shared layout and colour foundation.
- `public/icons/` holds the local transparent PNG icons for Home, Nearby, Saved and Profile. Reuse these icons and their labels consistently.
- Use `design/style-guide-v1.png`, `design/student-app-mockup-v1.png` and `design/organizer-dashboard-mockup-v1.png` as visual reference when available. The implemented shell is the baseline for student navigation.

### Shared student layout

- Build mobile-first. On desktop, center a 390 x 844 px iPhone-style preview with an 8 px dark frame, rounded corners, status bar, Dynamic Island and home indicator. Reduce its height to fit smaller desktop viewports.
- At viewport widths of 440 px or below, use the actual full-width viewport, remove decorative device chrome, and respect the bottom safe area.
- The screen content fills the available space above a persistent four-item bottom navigation bar: Home, Nearby, Saved, Profile, in that order. Home is initially selected.
- Use equal-width touch targets, a 24 px icon, a small label, a mint highlight behind the active icon and pine-green active text. Preserve accessible names, keyboard focus and the active-page indication.
- Use DM Sans, ivory #F7F6F0 for the app background, pine #075B50 for primary actions, mint #DDF2E8 for selected surfaces, ink #172F2C for text, muted #576560 for secondary labels and line #E1E0D8 for subtle separators. The broader brand palette also includes emerald #15866A and amber #B76A13.
- Keep the content area empty in the v1 baseline. Implement individual screens inside this shared content area as issues are assigned, reusing the shell, spacing, colour tokens and navigation.
- The v1 navbar switches the active tab locally. Screen content, real routing, event data, authentication and backend integration are later implementation tasks. Maintain the shell while adding these capabilities.

## 6. Hackathon delivery and judging

- Read context.md section 11 for the verified submission fields, official judging weights and delivery priorities. The deadline is 3:30 pm MYT on 19 December 2026.
- Working build (30%) and technical quality (20%) are half the score. Implement and verify assigned features through the actual user journey. Prioritize integration, working controls, meaningful data and clear fallbacks over additional visual polish or stretch features.
- Protect the core demo: organizer publishes/confirms an event, student discovers it, evaluates confirmation and travel options, and opens directions. Ensure changed or cancelled events are reflected in the student experience.
- Use the feature freeze target of approximately 2:00 pm MYT to leave time for integration, verification, recording and submission. Coordinate blockers promptly with responsible teammates.
- The required submission includes project name, track, summary, description, public GitHub repo, tools used and a 2-3 minute public or unlisted YouTube demo. Record actual working behavior and accurately disclose demo data and limitations. Optional proof fields and the full rubric are in context.md.