---
name: privacy
description: Personal data and how the code follows the GDPR - what's personal data (anything identifying a person, free text and a sole trader's business record included) and marking it where it's stored, controller and processors (each outside service with its agreement and where it keeps data), each kind's legal basis and how long it's kept, ended by a job, minimal by default and never public unless its owner chooses, people's rights (access, correction, erasure, restriction, export) and how each is done, who sees it and never in logs, error reports or URLs, made-up test data, the privacy policy kept in step with the code, and a checklist for a new feature holding personal data. Use when adding a table, column, form field, import, email, log or outside service that holds or sends personal data, deciding how long something is kept or who sees it, writing a retention job, handling a request to see, correct or delete someone's data, or changing the privacy policy.
---

# Privacy

**The project's `WOW.md` first.** This skill is a default from wow. The project's `WOW.md`, at its
root, replaces the rules it names. Where they disagree, `WOW.md` wins; where it's silent, this skill
holds. A difference found on the way goes into `WOW.md`, never into this file, which the next sync
overwrites.
A skill `WOW.md` skips (its directory under `skip`) doesn't apply there, nor do other skills' links to it.

**The project's own `<project>-privacy` skill** holds what's only that project's: its tables and columns
of personal data, its processors and how each is configured, each kind's basis and retention with the
job that ends it, how its people's rights are done, and its policy's address. `WOW.md` names it
(Additions); read it beside this one. It never repeats what this one says.

Every product with users keeps personal data, and the EU's General Data Protection Regulation (GDPR)
applies to all of it: what may be kept, why, for how long, who sees it, who else processes it, and
what people may ask for. This skill gives the law's terms and what the code must do about them; **it
isn't legal advice.** The policy, the processors' agreements and a basis in doubt are decided by
whoever answers for the product legally, and what's still open is marked **Open** in the project's
skill, with the issue that asks.

**This skill covers the GDPR only.** A member state's own acts, a data protection authority's guidance
and a sector's rules (health, finance, work) are the project's to add to its own skill, with whoever
answers for it legally.

Whether to keep the data at all is the `principles` skill's; who owns and may change it,
`ownership`'s. The examples are made up (an event search, its organizers, visitors and tickets).

## What's personal data

Any information relating to a person who is identified or can be, directly or indirectly, as together
with other data (GDPR Art. 4(1); where each article here was read: [sources.md](sources.md)):

- **Directly:** names, emails, phones, addresses, photos of people.
- **By what it links to:** an account and its sessions (IP address, browser), a ticket's buyer, a
  visitor's saved searches and follows; a row is personal data by whom it points to, without a column
  that names them.
- **Free text people write:** a note on an order, a comment, feedback: it holds whatever they put in.
- **A sole trader's business record:** a one-person business's name and address are a person's.
- **What comes from outside:** a register's or an import's people are personal data too, whoever
  published them (Registers and imports).
- **Special categories** (health, beliefs, ethnicity and the rest of Art. 9) need a basis of their own
  and are kept out unless the feature can't exist without them; asked of whoever answers legally first.

**Marked where it's stored,** so a review and a search see it: a column's comment starts
`Personal data:`, or `Personal data, private (<who sees it>):`, and says when it goes. The project's
own skill lists each table's columns and what's personal by link, and what's kept outside the
database: files in a bucket, queued emails, logs.

## Controller and processors

- **The controller** decides why and how the data is processed (GDPR Art. 4(7), [sources.md](sources.md)) and answers for it: usually the
  product. Where the product keeps data for its users' own purposes (an organizer's ticket buyers), it
  may be their processor instead, or both controllers; the terms and the policy say which, and the
  code treats the data that way (an organizer's buyers seen by that organizer, never another).
- **A processor** handles personal data on the controller's behalf (GDPR Art. 4(8), [sources.md](sources.md)): hosting and a managed database,
  email, file storage, analytics, error reports, a language model. Each is listed in the project's
  skill with what it gets, how it's configured, where it keeps the data (outside the EU/EEA needs a
  transfer basis, Art. 44–49) and its agreement (Art. 28), recorded once signed.
- **Seen but not processing:** a third party the visitor's browser talks to (map tiles, fonts, a
  CDN) sees their IP address; listed too, and served from the product's own origin where that's easy.
- **A new outside service that receives personal data** is a processor where it acts on the
  product's behalf, a controller of its own where it sets its own purposes: named in the project's
  skill and asked of whoever answers legally before it goes live, then named in the policy.

## Legal basis and how long it's kept

Each kind of personal data has one basis named (Art. 6 asks for at least one; the four a product
mostly meets are below) and one retention period (Art. 5(1)(e)), in a table
in the project's own skill:

| Basis | When | Example |
| --- | --- | --- |
| Contract | Needed to do what the person asked | A ticket buyer's name and email, to send the ticket |
| Legal duty | A law requires it | An invoice's buyer, kept as long as accounting law says |
| Consent | The person chose it, and can withdraw as easily (Art. 7(3)) | A visitor's follows and their emails |
| Legitimate interest | The product's need, weighed against the person's and open to objection (Art. 21) | Sessions' IP addresses, for security |

- **A period, not "forever":** every kind says how long, from what (the event's day, the account's
  deletion, the last sign-in).
- **Ended by a job, not by hand:** a scheduled job deletes or anonymises what's past its period, one
  `DELETE` or `UPDATE` by date, leaving out a record marked restricted (People's rights); the
  column's comment names the job. A period with no job yet is **Open**, with its issue.
- **Anonymised is gone:** stripped of anything that links it back (names, contacts, ids of people),
  not only hidden; what's left (counts, amounts, dates) may stay for statistics.

## Minimal by default

What the feature needs and no more (Art. 5(1)(c), Art. 25):

- **Ask for what's used:** a field nothing reads isn't asked for; a fact derived from the data (an
  organizer "verified", a visitor "over 18") rather than the data itself, where that's enough.
- **Private by default:** nothing about a person is public until they choose it, and a public page of
  theirs shows only what they entered for it, never their account's contacts.
- **Registers and imports:** data from an outside register about people is personal data, however
  public its source. It's used for what it was imported for (matching, prefilling a profile the person
  claims), kept private, and corrected at its source; contacting people found there is a basis of its
  own, asked first. People whose data came from elsewhere are told what Art. 14(1)–(2) lists, the
  source among it, by the earliest of three deadlines (Art. 14(3)): a reasonable period after it's
  obtained, at the latest a month; the first message to them, where it's used to contact them; and
  its first disclosure to another recipient; and before it's used for a new purpose (Art. 14(4)),
  which contacting them often is. A feature contacting the people an import found sends the notice
  with its first message at the latest. Only where telling each proves impossible or a
  disproportionate effort do other measures stand in, making it public in the policy among them
  (Art. 14(5)(b)), which is asked of whoever answers legally.

## Who sees it

- **Only those whose role needs it:** a buyer's contacts to the event's organizer, not to other
  organizers or visitors. How that's checked and tested, and links that grant access without signing
  in, are the `security` skill's (Permissions).
- **Never in logs, error reports, analytics or URLs:** an id in a log rather than a name or an email; a
  form's values not sent to error reporting; no email or name in a query string, where the browser's
  history, the server's logs and a referrer keep it.
- **Not indexed:** a page showing a person's data answers `noindex` unless they chose to be found.
- **Emails** go to the person they're about, or to whom may see that data; a printout or an export
  carries only what its reader needs.

## People's rights

The law asks that people can use these rights easily, free unless a request is plainly unfounded or
excessive, and get an answer within a month (two more for a complex one, said within the first),
electronically where possible when they asked that way (Art. 12; [sources.md](sources.md)); not that
each has a page. The project's own skill says how
each is done:

- **Always, in the product:** a way to ask for any of them from inside it (a link or a form), as good
  practice rather than the law's words; each request answered within a month (Art. 12) after
  checking who's asking.
- **Self-service where it's cheap:** editing one's own account, deleting it, and withdrawing each
  consent, which the law requires be as easy as giving it (Art. 7(3)).
- **By an admin until people ask often:** a full export, correcting a record's copy, and restricting
  a record or lifting it; a page for them when requests make it worth one (`principles`). Letting
  people see their own data online is good practice, not a duty the articles cited here set.

What each right asks:

- **Access** (Art. 15): whether the product keeps anything about the person at all, and where it
  does, a copy of it, in a commonly used electronic form when asked electronically (Art. 15(3)),
  leaving out what would harm others' rights (Art. 15(4)), with what Art. 15(1)–(2) lists: the
  purposes, the categories, the recipients, how long it's kept, the rights to correction, erasure,
  restriction and objection, the right to complain to a supervisory authority, any automated
  decision-making, and a transfer's safeguards outside the EU/EEA. What's the same for everyone (the
  rights, the complaint) the policy answers, linked from the response; the person's own is the copy,
  the purposes and categories that apply to them, the recipients theirs went to, and its source
  where it wasn't collected from them (the register and the day it was imported).
- **Export** (Art. 20) is narrower: what the person gave, where it's processed by consent or
  contract, in a structured, machine-readable format. One export a person and a machine can read is
  both copies, collected by the queries the project's skill names.
- **Correction** (Art. 16): an account's own data edited by its person; a record's copy as it was
  (a ticket as bought) corrected by an admin when asked.
- **Restriction** (Art. 18): asked while the person contests the data's accuracy or has objected
  (Art. 21(1)) and it's checked, in place of erasing what's processed unlawfully, or where the
  product no longer needs it but the person needs it for a legal claim. The data is kept and
  otherwise used only with their consent, for legal claims, to protect another's rights or for an
  important public interest (Art. 18(2)), and lifted only after telling the person (Art. 18(3)). In
  the code: a mark on the record, with its reason, that every query using the data leaves out but
  its storage and the person's own access and export; the retention job skips it until it's lifted,
  and an erasure the person asks for lifts it.
- **Telling recipients** (Art. 19): a correction, an erasure or a restriction is passed to each
  recipient the data was disclosed to (an organizer, an outside service), unless that's impossible
  or a disproportionate effort, and the person is told who they are when they ask: so what's
  disclosed to whom is known, from the code or a record.
- **Erasure** (Art. 17): deleting the account deletes or anonymises what's theirs alone (sessions,
  follows, a public page, files), and says what stays and why: records a law makes the product keep
  (accounting) until their period ends, then anonymised.
- **Objection and withdrawing consent** (Art. 7(3), 21): an unsubscribe link in every email sent by
  consent, a setting for each consent, as easy as giving it.

## Test data

Made up, never copied from production (`testing` skill, Writing tests). A copy of production for
debugging is anonymised before it leaves production.

## The privacy policy

The policy says what's kept, why, how long, who processes it and how people use their rights, in every
language the product has (`WOW.md`'s `languages`), for the reader's country. It's kept in step with
the code: **a change to what's kept, why, how long or who processes it changes the policy in the same
branch**, its text from whoever answers legally. Where people agree to it, its version is a constant
in the code, raised with each change that needs agreeing again.

## Checklist for a new feature holding personal data

- [ ] **Needed?** Only what the feature uses; a derived fact instead where that's enough
  (`principles`).
- [ ] **Marked:** each new column's comment says it's personal data, who sees it and when it goes; the
  project's skill's list updated.
- [ ] **Basis and retention:** a row in the project's table; the job that ends it, or **Open** with its
  issue.
- [ ] **Who sees it:** checked on the server, private by default, not in a public page, an index, a log,
  an error report or a URL.
- [ ] **Rights:** what access and export include and what erasure does with it, and whether a law
  keeps it longer; how a restriction marks it and which queries and jobs leave it out; whom a
  correction, erasure or restriction is passed to; a new consent withdrawn in the product where it's
  given.
- [ ] **From elsewhere:** imported people told what Art. 14(1)–(2) lists by the earliest of Art.
  14(3)'s deadlines.
- [ ] **Processors:** a new outside service receiving it named in the project's skill and asked about
  before it goes live.
- [ ] **The policy** changed in the same branch, in every language, its version raised where people
  agree to it.
- [ ] **Tests** with made-up data, and one showing that another account or organizer can't see it.
