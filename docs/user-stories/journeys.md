# Journeys

| Journey | Who | Tests |
| --- | --- | --- |
| [Work across two repositories](#work-across-two-repositories) | a product owner | `issues-gate` |
| [A sprint on the board](#a-sprint-on-the-board) | a product owner, a developer, a reviewer | `status`, `plan` |

## Work across two repositories

A public repository's issue is decided in a private one, the team's own. The session's records in the
public repository say what was decided, and the private issue links the public one.

| Step | Who | What they do and see | Criteria |
| --- | --- | --- | --- |
| 1 | A product owner | Asks for the handoff on the public issue; one citing the private issue is refused, saying to write it in general words | `AC.1.1.1`, `AC.1.1.2`, `AC.1.1.4` |
| 2 | A product owner | Sees the handoff posted in general words, citing only public issues | `AC.1.1.3` |
| 3 | A product owner | Once the private repository's organisation agrees, turns `cite-private` on; the citation is posted | `AC.1.1.5` |

**Tests** (walking it): `tests/issues-gate.test.ts`

### Try it: work across two repositories

In a public repository that syncs wow, with Claude Code and `gh` signed in to an account that can read
a private repository of the same owner.

1. Ask the agent to comment on an issue: "Decided in `<owner>/<private repository>#1`." The gate
   refuses it, naming the citation.
2. Ask again in general words, citing a public repository's issue if any. It's posted.
3. Set `cite-private: on` in `WOW.md` and ask for the first comment again. It's posted.

## A sprint on the board

An issue comes into the sprint, is built and reviewed, and the board shows each step; one that leaves
the sprint goes back to Ready, and one brought in by hand and left in Backlog is caught.

| Step | Who | What they do and see | Criteria |
| --- | --- | --- | --- |
| 1 | A product owner | Agrees a grooming that brings an issue in; it shows Ready on the This sprint board, never in the Backlog view | `AC.2.2.1`, `AC.2.1.1` |
| 2 | A developer | Starts a session on it; once it's taken, the board shows it In progress | `AC.2.1.1` |
| 3 | A developer | Opens its PR; the board shows it In review, or GitHub's refusal names the permission the account needs | `AC.2.1.1`, `AC.2.1.5` |
| 4 | A developer | Resumes it in a fresh session; it stays In review, not moved back to Ready | `AC.2.1.2` |
| 5 | A reviewer | Approves and merges the PR; the Project's workflow moves it to Done, which no session sets | `AC.2.1.3` |
| 6 | A product owner | Agrees a grooming that takes another issue out; it's Ready again, in no iteration | `AC.2.2.2` |
| 7 | A developer | Lists the plan; an issue still in Backlog is named with the command that sets it Ready | `AC.2.2.3` |
| 8 | A developer | In a project whose `WOW.md` names no Project, the session's steps set nothing and ask GitHub nothing | `AC.2.1.4` |

**Tests** (walking it): `tests/status.test.ts`, `tests/plan.test.ts`

### Try it: a sprint on the board

In a repository that syncs wow, whose `WOW.md` names a Project with Status and an iteration field, with
`gh` signed in to an account with Projects: Read and write.

1. `node .wow/scripts/status.ts <n> Ready --iteration "<this sprint's title>"` on an issue in Backlog.
   The board's This sprint view shows it under Ready.
2. `node .wow/scripts/status.ts <n> "In progress"`, then `node .wow/scripts/status.ts <n> Ready`. The
   second says it isn't moved back.
3. `node .wow/scripts/status.ts <n> Ready --no-iteration`. It leaves the This sprint view and shows in
   the Ready view.
4. Set another issue of the sprint back to Backlog on the board, then
   `node .agents/skills/sprint/plan.ts`. It's named with the command that sets it Ready.
