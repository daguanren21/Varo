---
"@varo-ui/cli": minor
---

Review editable component changes with `varo diff` or `varo update --dry-run`. CLI installs now record `varo.lock.json` so `varo update` can apply upstream changes without overwriting local edits or restoring local deletions. Review conflicts and untracked files before retrying.
