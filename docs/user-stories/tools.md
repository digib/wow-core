---
description: The tools a project pins are the ones that run, on every computer
---

# Tools

The tools a project pins in its committed files, held by the doctor (`.wow/scripts/doctor.ts`) and by
git's pre-commit hook (`.wow/scripts/check.ts --commit`).

## Story 15: The pinned pnpm writes the lockfile

**As a** developer, on a computer whose own pnpm isn't the one the project pins  
**I want to** be told so, and have a lockfile another pnpm wrote refused before it's committed  
**So that** an upgrade's diff holds only the upgrade, and every computer and the check install the same
way

- [x] `AC.15.1.1` A commit staging `pnpm-lock.yaml` is refused where the pnpm `package.json`'s
  `packageManager` pins would write it differently, the file left as it was staged and the refusal
  naming the pinned version and how to run it
- [x] `AC.15.1.2` A lockfile the pinned pnpm leaves as it is, and a commit that doesn't stage one,
  pass
- [x] `AC.15.1.3` The doctor says where the pnpm on the computer's PATH is of another major than the
  one pinned, and how to run the pinned one
