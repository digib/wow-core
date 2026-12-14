# Journeys

| Journey | Who | Tests |
| --- | --- | --- |
| [Work across two repositories](#work-across-two-repositories) | a product owner | `issues-gate` |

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
