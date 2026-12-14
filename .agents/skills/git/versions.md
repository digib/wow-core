# Versions and Releases

Beside `git`'s `SKILL.md`, which says what an agent writes: the commit types that decide the
version, `!` or a `BREAKING CHANGE:` footer for a breaking change, and never tagging by hand. This file says how the tag and its Release are made, for setting a repository's
versions up (`adoption` skill) or reading why a version came out as it did.

## The tag

After each merge `.github/workflows/version-tag.yml` tags `main` with the next version by
[semantic versioning](https://semver.org), from its commits' types as `SKILL.md` says, `X.Y.Z`,
annotated `Release X.Y.Z: <the PR's title>`. Before `1.0.0` a breaking change raises MINOR, as SemVer allows while the public interface isn't settled. With no tag yet, the first is
`0.1.0`.

## The Release

**Each version is a GitHub Release,** its notes the PRs merged since the last one, under
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/)'s headings by their commits' types: `feat`
Added, `fix` Fixed, anything else Changed, a breaking change marked (under Changed when it has no
`feat`, never Fixed: it changes what exists), and under a PR each `Projects:` footer of its commits
(what a change in wow asks of the projects that sync it: `adoption`'s `wow-repository.md`), a wrapped
one joined into one line.
They read as well as the PRs' titles do.

**A project whose readers want a file** (`changelog: file` in its `WOW.md`) gets the same notes in
`CHANGELOG.md` too, committed to `main` by the workflow and tagged with it: its branch protection lets
GitHub Actions push to `main`, and each merge is followed by that commit.
