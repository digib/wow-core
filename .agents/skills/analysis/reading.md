# A reading

Read when posting a reading on an analysis's issue, or briefing a subagent to make one.

## The comment

One comment for each reading, posted as it returns, not at the end:

```markdown
**Reading: what was read, and for which question** (YYYY-MM-DD)

- **Who read:** the session, or a subagent and on which kind of model (the most capable, a cheaper one).
- **Sources:** each address read, with its version or date where it has one.
- **Not confirmed at its source:** what it says without having read it there, or "nothing".
- **Carried over or checked:** a subagent's reading is carried over until the session reads at its
  source what a decision rests on; then it's checked, and says when.

What it found, with each claim beside the source it rests on.
```

What a source's line holds, by its kind:

| Kind | Its line holds |
| --- | --- |
| Law, a standard | The act or standard, the section or clause, the version or edition, the day read, the address |
| A provider's terms or service level | The address, the version or the day it took effect, the day read |
| Documentation | The address, the product's version, the day read |
| A list of requirements someone else keeps | Its owner, its version, the requirement's own number |
| Code | The repository, the path, the commit |
| A measurement | The command, what it ran against, the day |
| A person | Who, their role, when they said it |
| An earlier analysis | Its issue, carried over until read again at its source |

## A subagent's brief

A subagent's reading is bounded by what it's told, and the session sees only its summary. Its brief
opens with its scope:

- **The question,** and what's outside it.
- **The sources that count,** and those that don't: the jurisdiction, the documentation's own site,
  the repository's code. No general web search where the sources are known.
- **"Not settled from these sources" is an answer,** better than one taken from elsewhere.
- **Every address it opened, listed,** so the comment above names them.
