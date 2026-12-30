# The product's other repositories

A product's code, business issues, servers and defaults are often in several repositories, planned on
one Project. Each names the others in its `WOW.md`, so the sync can check them and the coding agents'
sessions read them.

A product's other repositories (digib/wow-core#217) are `WOW.md`'s `repos:`, each `owner/name` with its clone's
path from this repository, `../<name>` where none is written, in every repository of the product
(`templates/WOW.md`). The sync checks each clone: one that's not there, isn't a repository's root, or
whose `origin` is another repository's is named `unread`, and the sync and `--check` exit 1, so a
missing clone is never read as an empty one. It reads each clone's `WOW.md` as its `origin/HEAD` has it,
as last fetched: where it names the same `project:`, the two lists (each counting its own repository),
`sprint` and `roles` are compared, and each difference named `differs` until they agree; one with no
`WOW.md`, or on another Project, is `read only`. Each listed clone is opened to each coding agent as
that agent's adapter says, cloned on this machine or not, so the settings committed are the same on
every machine (`directories` in `.wow/coding-agents/<agent>/adapter.ts`). Where the adapter's agent has
a list of directories in its settings, the sync merges the clones into it, the project's own entries
kept (`../infra/` the same as `../infra`) and one the sync added that's no longer listed removed; where
it has none, the sync names what its users do instead. What that is for each agent, and whether wow's
deny rules reach the files there, is its adapter's `README.md`, under What the sync writes.

**The repositories on this Project** are this one and each listed one whose `WOW.md` names the same
`project:`, read once in `.wow/scripts/repos.ts` and printed by `node .wow/scripts/repos.ts`, one a
line (digib/wow-core#219). The sprint's issue is found among them (`sprint`'s `sprint-issue.ts`),
`plan.ts` names their issues as its own, grooming's searches run in each, and their milestones
are compared, each stage's counts summed (`.wow/scripts/milestones.ts`, digib/wow-core#246; `sprint`'s
`preparing.md`). A listed clone that can't be read fails each of them, since whether its repository
is on the Project can't be told: clone it, or `git -C <path> remote set-head origin --auto` where
its `origin/HEAD` is missing, as the line says. Each `WOW.md` is read as the clone last fetched it, so
a sibling that joined or left the Project since is read as it was: `git fetch` in each clone before
planning or grooming. A
public repository whose sibling on the Project is private turns `cite-private` on, its organisation
agreeing that the sibling's name is published, or keeps its sprint's issue in a private repository:
the issues gate refuses the sibling's name in a public record otherwise (`sprint`, The sprint's issue).

**A repository serving several products,** shared infrastructure say, names no one product's `project:`
(or its own team's), since each of its issues has one milestone and a product's stages aren't the
others'. It's then `read only` to each product's repositories, and left out of their milestones'
comparison; its issues can still be added to each product's Project they serve, shown in its views and
plan as another repository's (digib/wow-core#246).
