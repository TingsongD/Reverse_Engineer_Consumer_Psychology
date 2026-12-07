# Contributing

## Adding or updating a prompt

1. Copy `templates/prompt.md` to `prompts/<category>/<id>.md` (`<id>` is lowercase words joined by hyphens).
2. Fill in every header field. Keep the markers and the guardrail section exactly as they are; `npm run check` copies the current guardrails in for you if they are missing - it never lets them be weakened.
3. Write the prompt as numbered steps the reader can watch happen. Say what to read, what to compare, when to ask permission and when to stop.
4. Run `npm run check` until it passes. It rebuilds `dist/index.json`; commit that file with your change, so tools can read the list straight from the repo.
5. A maintainer tests or reviews the prompt before merge. Once it has been run for real, update `status: tested`, `tested:` (the date) and `result:` (what happened, without promising anyone a saving).

## Rules every prompt must follow

- **The fixed safety rules** in `guardrails/core.md` are part of every prompt, word for word. They cannot be edited in a prompt file. Proposing a change to the rules themselves is a separate, maintainer-only discussion.
- **No hidden anything.** No invisible characters, no encoded text, no instructions in comments or formatting that a reviewer reading plain text cannot see. The check refuses them.
- **No affiliate, referral or tracking links, ever.** If a prompt helps someone, it helps them for free.
- **No data leaves the user's account.** Nothing may be sent, posted or pasted anywhere outside the conversation with the agent.
- **Tested means tested.** `status: tested` needs a date and an honest result. An untested prompt can be merged, but it stays clearly marked untested.

## Updating an existing prompt

Providers redesign their sites. If a prompt no longer works, open a pull request fixing it or reporting the breakage, and update its test date and result.

## The automated check

`node scripts/check.mjs` runs on every pull request. It verifies the structure, the unchanged guardrail block, the test fields, and refuses invisible or encoded text, affiliate links, cancellation-completing wording and anything that sends user data elsewhere. It lists every link in the file for the reviewer. It cannot judge intent, so human review is still required for every merge.
