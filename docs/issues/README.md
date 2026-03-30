# Issue Management

This directory contains local development notes for GitHub issues.

⚠️ **IMPORTANT:** GitHub issues are the source of truth. These files are temporary development artifacts only.

## Structure

- `backlog/` - Issues not yet started
- `in-progress/` - Currently being worked on
- `done/` - Completed issues
- `archived/` - Old or cancelled issues

## Workflow

1. Create GitHub issue FIRST
2. Optionally create local file for development notes
3. Reference only GitHub issues in all GitHub content
4. Delete local files after development is complete

## File Naming

Use format: `{issue-number}-{short-title}.md`

Example: `100-phase4-advanced-features.md`

## Template

```markdown
# Issue #{number} - {Title}

⚠️ Source of truth: https://github.com/sabry-awad97/electron-meditrack/issues/{number}

## Development Notes

[Your personal notes, explorations, and working thoughts]

## Progress

- [ ] Requirements finalized
- [ ] Architecture approved
- [ ] Implementation started
- [ ] Testing completed

---

DELETE THIS FILE after development is complete.
```
