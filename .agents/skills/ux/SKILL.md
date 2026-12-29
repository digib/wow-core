---
name: ux
description: How the product works for the people using it - user stories for what's built (who from one list of roles, what they want, why; numbered, testable acceptance criteria kept when stories move, their links checked; written in the branch that builds the behaviour, while plans stay in issues), journeys walking the stories across roles and days with Try it steps from a seed scenario, hearing from people (from the page they're on or in a conversation, answered, read at grooming), and an interface for people - forms without scripts where the stack allows, an error at its field from a stable code keeping what was typed, a pending state, phone first, accessible by role, name and keyboard, lasting addresses, each of the product's languages. Use when writing or changing a user story, its acceptance criteria or docs/user-stories/, a journey or its Try it, a PR's Try it, a feedback or help feature, feedback from a conversation, a form or its errors, or checking a page on a phone, by keyboard or in another language.
---

# UX

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, fills in its settings (`languages`, `stories`, `tests`) and replaces the rules it names. Where they disagree, `WOW.md`
wins; where it's silent, this skill holds. A difference found on the way goes into `WOW.md`, never into
this file, which the next sync overwrites. A project whose only users are its team skips this skill,
saying why in `WOW.md`. A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.

**The project's own `<project>-ux` skill** holds what's only that project's: its stack and components,
its seed scenarios, where its stories and journeys are. `WOW.md` names it (Additions); read it beside
this one. It never repeats what this one says. The designer owns this skill, the technical lead where
there's none (`sprint`, Roles). How the product looks (colours, contrast, focus, sizes)
is the `design` skill's; how a test names the criteria it checks is the `testing` skill's; which choices
a form offers is the `ownership` skill's (Offer only choices people can answer). The examples are
made up (an event search, its organizers and visitors).

## User stories

What the product does today, written for the people it's for. Plans and ideas are issues, with their
acceptance criteria as the checklist; a story is written in the branch that builds the behaviour,
its criterion beside the test that checks it. Once its issue closes, the story is what's left saying
what the product does. The order a change takes, from the criterion on its issue to the criterion
ticked, is the `testing` skill's (Writing tests).

- **Who, what they want, why:** "As an organizer's owner, I want to copy last year's event, so that I
  don't type it in again."
- **Who is a role from one list,** kept at the top of the stories' index, one role a bullet: the roles
  the product's permissions tell apart (a visitor, signed in or not; an organizer's owner; an
  organizer's staff; an admin), plus anyone and a background job. "As a" starts with one, its situation
  after ("an organizer's staff, at the door"), so what each role can do is found by its name, and a
  role with few stories stands out.
- **In the glossary's words:** a story or journey calls each thing what `docs/glossary.md` does
  (`documentation` skill, One word for one thing).
- **What a person sees and does,** not how it's built: "the copy opens with last year's venue and
  prices, its date empty", not "the action clones the row".
- **Criteria testable and numbered,** `AC.<story>.<group>.<n>` (`AC.12.1.2`), each ticked only when a
  test checks it (`testing` skill, Tests and the stories they check).
- **Numbers are kept** when stories move between files; a story moved back to an issue leaves a gap.
- **A change to what a page does changes its story** in the same branch: its criteria, its tests'
  tags, its journeys.
- In `docs/user-stories/` by area, one file per area, indexed in its `README.md`: every story, its file
  and its journeys. A story starts from [story-template.md](story-template.md).
- **Each link has one home, and the others are found from it:** a story's tests are the tests' tags
  (`testing` skill), never a second list kept by hand beside them; a journey's stories are the criteria
  its steps name. What's linked by hand and checked by nothing drifts: the index misses stories, its
  lists disagree with the tags.
- **Checked, so they don't drift:** the project's `check` runs
  `node .agents/skills/ux/check-stories.ts` from its root, which refuses a story in a file and not in
  the index (or the other way round), an "As a" starting with no role from the list, a role on no
  journey's step, a criterion a journey names that no story has, a journey's test that tags none of its
  criteria, a criterion ticked that no test tags, a tag naming no criterion, and, where the index keeps
  a story's journeys or tests, any but those the steps and tags give. `WOW.md`'s `stories` and `tests`
  say where they are, if not in `docs/user-stories/` and `tests/`.

How they link, each arrow one `check-stories.ts` follows:

```mermaid
flowchart LR
  roles["Roles' list, in the index"]
  index["The index's line"] -->|"lists"| story["Story, in its area's file"]
  story -->|"As a"| roles
  story -->|"has"| criterion["Criterion AC.4.1.2"]
  tag["A test's @covers tag"] -->|"names"| criterion
  step["A journey's step"] -->|"names"| criterion
  step -->|"who"| roles
  walks["A journey's Tests line"] -->|"lists a test tagging"| criterion
```

## Journeys

A story says what one feature does; a journey walks several in the order people meet them, across
roles and days: an organizer publishes an event, visitors buy tickets, sales close, visitors are
reminded the day before, the organizer checks them in at the door. The gaps between stories show here:
what no single story owns (a cancelled event that still sends reminders).

- In `docs/user-stories/journeys.md`, from [journey-template.md](journey-template.md): its roles (from
  the stories' list), its steps in order with the criteria each shows, the end-to-end tests that walk
  it, and **Try it**. A step that runs on the clock names its job's test on the step; a test that
  walks nothing isn't the journey's.
- **Every role has a journey,** and a story or an end-to-end test on none is either a journey's
  missing step or named in the index as standing alone (a security header, a page's speed).
- **Try it** walks it by hand from a known starting state: a seed scenario, never SQL. What a step
  needs that no scenario sets up becomes a scenario, so the next person starts from it too.
- **A pull request's Try it** links the **Try it** of each journey the change is on and adds only what
  the change adds. A change to a journey's steps goes into the journey, so it outlives the PR.
- **Run it as written** before the PR, at a phone's width, and without scripts where it says so.

## Hearing from people

What people say shapes what's built, so the product asks where they are, and the team records what it
hears elsewhere:

- **From the page they're on:** a way to ask for help, say what doesn't work or share an idea, sending
  the page with it (its path, never its query, which can hold a secret link).
- **A thread, answered and closed:** each request is answered by the team on its own page, and closed
  as resolved or dismissed with an answer they see; nothing stays unanswered.
- **From a conversation** (a call, a meeting, a message, a talk with someone who may buy): the team
  hears it outside the product, so its record is an issue, opened the same day by whoever heard it,
  since what isn't written down is lost and its person goes unanswered:
  - **In the words the person used,** with who they are to the product (a role from the stories'
    list, or someone not using it yet) and when it was said.
  - **Existing issues first** (`issues`, Issues): what an open issue already covers goes there
    as a comment with the case; the new issue holds only what's new, and links the rest.
  - **Its form by what it is:** one need is a feature issue; what doesn't work is a bug; several
    questions, or a need with no clear answer, is an analysis issue, ending in decisions.
  - **The person is named** by a first name or a role by default. More (a last name, how to reach
    them) is added only where answering them needs it and the team has it nowhere else: no more
    than that (`privacy` skill, Minimal by default), and never in a repository that people outside
    the team read. Where the project keeps such people's details elsewhere, the issue links there.
  - **The person is answered:** the issue says who tells them and what (an analysis issue's **Who
    asked, and who answers them**, a feature issue's **Context**), and telling them is an item on
    its checklist. It isn't closed before they're told, as a thread in the product isn't; where a
    PR closes it first, its handoff's **Left** names the answer still owed.

  ```mermaid
  flowchart LR
    heard["Heard in a conversation"] --> open{"An open issue covers it?"}
    open -->|"yes"| comment["A comment there, with the case"]
    open -->|"what's new"| kind{"What is it?"}
    kind -->|"one need"| feature["Feature issue"]
    kind -->|"doesn't work"| bug["Bug"]
    kind -->|"several questions"| analysis["Analysis issue"]
    feature & bug & analysis --> told["The person told, a checklist item"]
    told --> closed["Closed"]
  ```

- **Read at grooming** (`sprint` skill): what came in since the last one, its patterns becoming
  issues in the words people used, each linking the requests it came from; and what the team heard in
  conversations, each with its issue and whether its person has been answered.
- **The feature is kept small:** in the product's language for the reader, limited per hour against floods, its text
  never shown to others; where it adds a queue someone must work, its cost is weighed first
  (`principles` skill).

## The interface for people

WCAG's criteria are the `accessibility` skill's, read with its reader and never restated here: what
follows a criterion's name is the core's own, beside it.

- **Forms work without scripts** where the stack allows: a plain form posting to the server, the page
  showing the result, redirected after a save. A script improves it, never replaces it; a control only
  for browsers without scripts is hidden by CSS, so the page doesn't jump when the script starts.
- **Where the stack renders forms in the browser,** the project's own `<project>-ux` skill says so
  once. There the server still checks everything it's sent, the rest of this list holds, and the
  check without scripts is skipped for those forms.
- **Beside 3.3.1 Error Identification:** an error is said at its field, read out with it
  (`aria-describedby`, `aria-invalid`), and what was typed is kept: nothing is typed twice. The page
  says at the top that something's wrong, and where.
- **An error tells the person what happened,** in their language, never as a raw exception or a
  stack trace. Its text is chosen by the error's code, which stays the same when the wording
  changes.
  One they can't put right also shows a short reference to give to support, who find what happened
  from it.
- **A request that makes a person wait shows it's pending** where it was started, and the state is
  cleared on success, on failure and on cancel, never left on; it's a status message.
- **Beside 3.3.2 Labels or Instructions:** a group of choices is a `<fieldset>` with a `<legend>`.
- **Numbers people type** (prices, amounts) are text fields with `inputmode="decimal"` or `numeric`, so a
  phone shows a number pad and `4,50` and `4.50` both work; never `type="number"`.
- **Phone first,** at three widths, written here and nowhere else: a phone's (360 px), a tablet's (768)
  and a big screen's (1920). Built at the phone's and checked at all three, every public page by a test
  (`testing` skill, End-to-end tests); nothing scrolls sideways; targets as the `design`
  skill says (What's seen of accessibility); inputs at least 16 px, or phones zoom in on focus.
- **Beside 1.3.1 Info and Relationships and 4.1.2 Name, Role, Value:** semantic HTML first, ARIA
  only where it's needed, and headings in order.
- **Found by role and name:** tests and scripts find elements by role and name, as a screen reader
  does, not by styling classes. The level aimed at, and the checks that show it, are the
  `accessibility` skill's.
- **Every one of the product's languages** (`WOW.md`'s `languages: ui`): each text people read is
  in all of them, as the `languages` skill says.
- **Things' addresses** are `<slug>-<short id>` (`/events/summer-jazz-k3f9`): the id decides which
  thing it is, the slug is read for people, and an address with a stale slug redirects to the current
  one with a 301, so a renamed thing's old links still work.

## Finishing a change

Before its PR, each behaviour the branch changed (its last version, not only its first):

- **Its story:** criteria current, ticked only where a test checks them, the tests' tags naming them;
  a new story in the index, its "As a" from the roles' list.
- **Its journeys:** steps, criteria and tests current, and each story whose criteria a step names
  linking the journey back; **Try it** run by hand as written.
- **Its pages:** at the three widths, by keyboard, without scripts where a form has both, in each of
  the product's languages.
- **Its accessibility:** as the `accessibility` skill's Finishing a change says, an agent's reading
  of each changed journey among it.
