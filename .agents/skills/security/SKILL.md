---
name: security
description: What a change touching access, input or an outside service is checked for - text from people shown to others (escaped, rich text only through an allow-list sanitiser, tested with markup), links and redirects from input (https, the site's own paths), response headers (CSP, HSTS, nosniff, referrer policy, frames refused), permissions checked on the server for every action, page and file by role, record and state, 404 for pages one mayn't see, links that grant access (random, hashed, expiring), input validated by a schema, SQL parameterised, uploads checked by content, outside services (fixed addresses, timeouts, answers validated, least-access keys), secrets out of the repository and logs, the database off the internet, rate limits, dependencies audited. Personal data is the privacy skill's. Use when writing an action, form or page, adding a role, showing text people wrote, building a link that grants access, calling an outside service, handling an upload, secret or header, or reviewing a change for security.
---

# Security

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, replaces the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill
holds. A difference found on the way goes into `WOW.md`, never into this file, which the next sync
overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.
wow's words are defined in its [glossary](../documentation/references/glossary.md).

**The project's own `<project>-security` skill** holds what's only that project's: its framework's
functions for each rule below, its roles and where they're checked, its headers' values, its rate
limits, its hosting and how its database is reached. `WOW.md` names it (Additions); read it beside this
one. It never repeats what this one says.

Everything a person typed is untrusted: on others' pages, on their own, and in admins' views. So is
everything an outside service answers. The rules are stack-neutral; a web framework appears only as an
example. What's personal data, why and how long it's kept, who of those allowed may see it, and keeping
it out of logs, error reports and URLs are the `privacy` skill's; the access checks that enforce it are
this one's. The examples are made up (an event search, its organizers, visitors and tickets).

## Text from people shown to others

- **Escaped by the framework:** a template's expressions are escaped; its raw-HTML escape hatch
  (`innerHTML`, `v-html`, `dangerouslySetInnerHTML`, `set:html`) is for the site's own text only.
- **HTML built in code doesn't escape:** a template literal, `innerHTML`, a map popup's HTML. Prefer
  `textContent` and DOM APIs; where a string of HTML is needed, escape every value from data, keys too.
- **Rich text only through a sanitiser with an allow-list:** a few elements and attributes, links as
  below, the rest removed; never a deny-list of what's dangerous.
- **Not into names:** a person's text never becomes a class, an attribute's name or a script's code.
- **Tested:** a page showing people's text has a test that writes markup into it (an event's title of
  `<img src=x onerror="window.injected=true">`) and checks it shows as text and runs nothing.

## Links and redirects from input

- **Links from data:** `https:` (and `mailto:` where it's an email) only, checked when saved and again
  when shown, escaped as an attribute's value; never `javascript:` or `data:`.
- **Redirects** (back after signing in, a return address in a form) only to the site's own paths: `/…`
  but not `//…` or `/\…`, which browsers read as another host.
- **Messages from the address** (`?saved`) are fixed texts chosen by a flag, never text from the query
  string, so no one can make the site say what they like.

## Response headers

Set for every response, the static files and prerendered pages included, in one place:

- **A content security policy:** scripts and styles from the site's own origin and the few it names;
  `frame-ancestors 'self'`, with `X-Frame-Options: SAMEORIGIN` beside it, so other sites can't frame its
  pages. A page made to be framed elsewhere (an organizer's events on their own site) sets its own, is
  read only and shows only what anyone may see.
- **`Strict-Transport-Security`**, `X-Content-Type-Options: nosniff` and a `Referrer-Policy`
  (`strict-origin-when-cross-origin`, or `no-referrer` on a page whose address holds a secret).
- **In headers, not `<meta>`:** browsers ignore `frame-ancestors` there.

## Permissions

- **Checked on the server, every time:** every action, every page and every file served checks the
  signed-in user before it reads anything else. A hidden button or link isn't protection.
- **By the user's role on that record:** an id from a form or the address is checked to belong to what
  the user may act on (an organizer's own event), never trusted because the page offered it. **Another
  user's row** is the case to test, for reading and for changing.
- **And by its state:** an order changes only while its event takes orders; a review only applies to
  what still waits for one.
- **Pages for some roles answer 404** to everyone else, so they don't reveal that they exist; a view
  for some roles inside a public page falls back to what everyone sees.
- **Each rule written once:** a helper that every page or action for a role starts with, so a new role
  changes one place.
- **Roles from configuration only rise:** a list of admins' emails grants a role at sign-in but never
  lowers one, so a mistaken edit can't lock anyone out; the last admin can't remove themselves.

## Links that grant access

A confirmation link, an order's page, an invitation: whoever holds the link has what it grants.

- **Long random tokens** (at least 128 bits from a secure random source), never a guessable or
  sequential id.
- **Hashed when kept,** compared by hash, never logged; the page answers 404 to anyone without it.
- **Expiring,** or used once, where they can; one that can't expire grants only what concerns its own
  record, never more (publishing the person's data needs them signed in).
- **No referrer and not indexed:** the page sends `Referrer-Policy: no-referrer` and `noindex`.
- **A link asked for by email** goes only to the address it's for, and says nothing to someone asking
  with another's address.

## Input and SQL

- **Validated at the edge by a schema** (zod, valibot, a JSON schema): types, lengths (`max(200)` for a
  title), allowed values, ids' format. What the schema refuses never reaches the code behind it.
- **Normalised once:** phones to E.164, emails trimmed and lowercased, money and quantities as integers
  (cents, grams) parsed from what people type.
- **SQL parameterised,** through the query builder or tagged templates with interpolated values; never
  built by concatenating strings, and a lint rule enforcing it where there is one.
- **Request bodies limited:** the framework's limit and the proxy's in front, so a huge body is refused
  before it's read, and the form says why at its field (`ux` skill).
- **Forms checked for their origin** (CSRF): the framework's origin check or a token, on for every
  form that changes something.

## Uploads

- **Checked by their content,** not their name or type: read as the kinds allowed (JPEG, PNG, WebP) up
  to a size, and stored re-encoded, so nothing is served as it came. An SVG named `.jpg` is refused.
- **Stripped of metadata,** a photo's GPS position and time included (`privacy` skill).
- **Private until shown:** a bucket with no public access, each file served through a check of who may
  see what it belongs to; never a file served from a key that came from the request.

## Outside services

- **Fixed addresses:** the server calls the services it names. Fetching an address someone typed (a
  feed, a map service) goes through one function: `https:` at the usual port, hosts on an allow-list,
  never one resolving to a private, local or reserved address, each redirect checked again.
- **Timeouts and size limits** on every call, and what happens when it fails said to the person.
- **Their answers validated** by a schema, and shown escaped like any other text. A language model's
  answer is checked against what it may name (the event's own tickets), so nothing outside them comes
  back.
- **Their keys with the least access they need:** read only where reading is all, one key per use,
  never in client code.

## Secrets

- **In the environment,** read only by server code; never in the repository, client code, logs,
  issues or PRs. The committed example file holds only local values, marked as such.
- **Rotated** when someone who had them leaves, when one leaks, and on the provider's schedule; the
  project's skill says where each is set.
- **Never printed:** an error or a log names which setting is missing, not its value.
- **Scanned, not looked for by eye,** before a repository or its export is made public or handed to
  someone outside the team, and at the monthly codebase review (`sprint`): a secret scanner over the
  files and over the whole history, since a secret removed from the files stays in the commits that
  had it. With [trufflehog](https://github.com/trufflesecurity/trufflehog), every result kept, the
  unverified and unknown ones too, which are read rather than trusted:

  ```bash
  trufflehog filesystem <dir> --results=verified,unverified,unknown   # the files as they're published
  trufflehog git file://. --results=verified,unverified,unknown       # every commit of the history
  ```

  `<dir>` is what goes out (an export, or a fresh clone), not a working checkout, whose
  `node_modules/` and `.git/` the scan would read too.

  `--fail` exits non-zero when it finds one. Verifying a result calls the provider it belongs to, so
  the scan needs the network; `--no-verification` keeps it offline. What it found and covered is said
  where the review is recorded. One found in the history is rotated (above), not only removed, since
  every clone keeps it.
- **Out of a coding agent's reach:** a secret an agent reads is in its conversation, and from there in
  a log, a commit or a PR. wow's `.claude/settings.json` denies Claude Code reading or editing the usual
  secret files, at any depth under the directory the session started in: `.env`, `.env.*`, `*.env`
  and `.envrc`, but not the templates (`.env.example`, `.env.sample`, `.env.template`, `.env.dist`);
  private keys and certificates (`*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa`, `id_ecdsa`,
  `id_ed25519`, `id_dsa`); credentials (`.netrc`, `.git-credentials`, `credentials.json`,
  `auth.json`); and local settings files (`settings.local.*`, Claude Code's own
  `.claude/settings.local.json` among them, which keeps its approvals there itself). The list is the
  usual names, not every secret a project has. The rules cover its file tools and the file commands it
  recognises in Bash (`cat`, `head`, `sed`, a redirect), not a command that reads files without
  naming them (`grep -r`), a script that opens them itself, or a file above the directory a session
  started in.
  - **Tools' tokens:** a command-line tool's token is often kept outside the repository, in the
    system keychain or the tool's own files, where no file rule reaches it. The same settings deny
    Claude Code the usual commands that print one: gh's (`gh auth token`, `gh auth status` with
    `--show-token` or `-t`, `gh auth git-credential`), git's credential helpers (`git credential
    fill`, `git credential-*`, `git-credential-*`), the keychains (`security find-generic-password`,
    `find-internet-password` and `dump-keychain` on macOS, `secret-tool lookup` and `search` on
    Linux), and the cloud CLIs' (`gcloud auth print-access-token`, `print-identity-token` and
    `config config-helper`; `az account get-access-token`, `az acr login --expose-token`; `aws
    configure get` of a secret key or session token, `aws configure export-credentials`, `aws sts
    get-session-token`, `aws sso get-role-credentials`, `aws ecr get-login-password`, `aws
    codeartifact get-authorization-token`). `env` and `printenv` aren't denied, since they're
    everyday debugging: a token belongs in the keychain or the tool's own store, not exported in the
    shell the agent runs in (`GH_TOKEN`), where any command can print it. The rules match a
    command's text, so another way of writing it (`sh -c '…'`, a flag spelt differently, the
    program's full path, a script that runs it) gets past them: they stop the usual slip, not an
    agent set on it. A `!` exception carves out only paths, so a project that needs one of these
    commands skips `.claude/settings.json` in `WOW.md` and keeps its own rules. Where the organisation
    manages the same rules ([managed settings](../adoption/agents-account.md#managed-settings)),
    skipping doesn't open one: the person runs the command in their own terminal, or an Owner
    removes the rule from the managed settings.
  - **The home directory's token files:** the same settings deny Claude Code `Read` and `Edit` of
    `~/.aws/`, `~/.config/gh/`, `~/.config/gcloud/`, `~/.azure/`, `~/.ssh/`, `~/.git-credentials`
    and `~/.netrc`. Like the rules above they match the file tools and the commands Claude Code
    recognises; with the sandbox on (below) they also bind every sandboxed process. A project whose
    sandboxed commands must read one (a `git@` remote needs `~/.ssh/`) adds a `!` rule of its own
    (`Read(!~/.ssh/**)`), as below; without the sandbox, `git` and `ssh` aren't affected. Other
    tools' tokens there (`~/.npmrc`, `~/.docker/config.json`, `~/.kube/config`) aren't on the list.
  - **A project's own:** another secret path is a deny rule of the project's own in its
    `.claude/settings.json`; a path it must read is a `!` rule there, such as `Read(!.env.test)`. A
    `!` rule carves its paths out only of the rules before it in the same file, never another settings
    file's, so the sync keeps wow's rules first and the project's after them. Each one's reason goes
    under `WOW.md`'s Differences.
  - **The sandbox:** Claude Code's sandbox also stops what the rules miss, every process's reads
    included. It holds against a command written to get past the rules, but only for the paths and
    network it denies, and only with unsandboxed commands turned off
    (`sandbox.allowUnsandboxedCommands: false`); a token reached through the keychain's service, or
    in a file it doesn't deny, it doesn't stop. What holds whatever the agent runs is a token that's
    worth little: short-lived and with the least scope its work needs. The sandbox isn't a default:
    neither the synced settings nor the organisation's managed ones turn it on (digib/wow#253). It gets in the
    way of what every session does: on macOS a browser can't start, pnpm can't create its temporary
    directory, and git can't write `.git/config` or `.git/hooks`, nor switch or pull a branch that
    changes a skill, since the sandbox keeps `.agents/skills/` and `.claude/settings.json` read-only
    to commands. With unsandboxed commands allowed, a refused command reruns outside it after one
    prompt. Keeping a person's own token out of reach is a separate OS user's or a container's
    (`adoption`'s `agents-account.md`). A project turns it on in its own settings (`sandbox` in
    Claude Code's settings), and says so in `WOW.md`. On macOS, `gh` and `pnpm` verify TLS
    through the system's trust service, which the sandbox shuts off unless
    `sandbox.enableWeakerNetworkIsolation` is set; that opens the service to every sandboxed process,
    a path out the sandbox doesn't watch.

## Reaching the database

- **Not open to the internet:** no public address, or a managed database's public access turned off;
  the app reaches it over a private network.
- **People reach it through a tunnel** over the app's server, never an IP allowlist: home and mobile
  addresses change, and the database would be open meanwhile.
- **TLS** to a managed database, verifying its certificate.
- **Users with the least rights each needs:** the app's own user without rights to change the schema
  where migrations run as another; a read-only user for reports and people looking.

## Rate limits

On sign-in and sign-up, forms that send email, and anything costly (a language model, an upload, a
search that scans): per client address, or per account once signed in.

- **Counted from what's there** (the rows an action creates) or in memory on one server, before adding
  storage for it (`principles`).
- **The client's address** from the header the project's own proxy sets, never one a client could send.
- **Off where tests run,** by a setting, never by a branch in the code; over a limit, the answer says so
  in the person's language.

## Dependencies

Audited each week, at grooming or refinement (`pnpm audit`, or Dependabot's security alerts where `WOW.md` names
them) and upgraded each month at the codebase review (`sprint`, Preparing the planning and
Beyond the sprint); a security fix sooner, alone. A new dependency is
weighed first (`principles`).

**An issue per fix,** not per advisory: type `Bug`, labelled `area:security`, so advisories one
upgrade closes together share an issue and its PR. Its body lists each advisory it closes: the
package, the advisory's ID and its severity, and where it's reached; then the version that fixes
them. An advisory whose fix differs from the others', or which has no fix yet, has an issue of its
own; one with no fix yet still opens, saying what it waits on and how the risk is reduced until then.
A new advisory is searched for by its ID before an issue opens (`issues`, Issues): one an open
issue lists, or whose fix that issue's also brings, is added there rather than duplicated. One the
fix turns out not to close moves to an issue of its own and is struck from the first. **Reached in
production** means a dependency the running product loads, its affected part used; a tool only
development or the build runs isn't.

**Its Priority from severity and reach,** the highest the table gives any advisory it closes,
recommended by the agent, asked for at once rather than left for the next planning, and set as
`issues`'s Setting Priority says:

| Advisory | Priority | Waits no longer than |
| --- | --- | --- |
| Critical or high, reached in production | `Urgent`: an incident, the technical lead's call as well as the product owner's, said on the sprint's issue | A day |
| Critical or high, not reached in production; moderate, reached | `High` | The next planning |
| Moderate, not reached; low | `Medium`, or in the monthly upgrade | The monthly upgrade |

## Reviewing a change for security

For a change touching access, input shown to others, a link that grants access or an outside service
(`session` skill's review); one holding personal data is reviewed against `privacy`'s checklist
too.

- [ ] **Text from people:** escaped everywhere it's shown, no raw HTML; a test with markup in it.
- [ ] **Links and redirects:** only `https:` and the site's own paths.
- [ ] **Permissions:** checked on the server for each new action, page and file, by role, record and
  state; a test that another user's row can't be read or changed.
- [ ] **Links that grant access:** random, hashed, expiring, not indexed, no referrer.
- [ ] **Input:** a schema with lengths and allowed values; SQL parameterised; a body limit.
- [ ] **Uploads:** checked by their content, re-encoded, private until shown.
- [ ] **Outside services:** a fixed address or the checked fetch; a timeout; the answer validated.
- [ ] **Secrets:** none in the diff, the logs or the client bundle.
- [ ] **Headers:** a new route keeps them, or sets its own with why.
- [ ] **Rate limits:** a new action that emails, writes much or costs money has one.
