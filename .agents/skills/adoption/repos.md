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
