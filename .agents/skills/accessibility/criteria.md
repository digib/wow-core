# Every criterion's home and check

The success criteria of WCAG 2.2 at levels A and AA: 31 and 24, 55 in all. Each has the skill that
says its rule, and what checks it. Source: Web Content Accessibility Guidelines (WCAG) 2.2, W3C
Recommendation of 12 December 2024, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/>, each number,
name and level read in wow with the skill's reader (`wcag.ts`) on 2026-12-29. What each criterion
asks is read with it too, never from this table. A test in wow refuses a criterion of the standard's
that's missing here, or one with no reading on record.

## What checks it

Named as the skill's sections name them (The checks that fail; What a test can't judge):

- **scan:** the scan of every public page and of each revealed state. It decides part of a
  criterion at most (an image has an alt text, not whether it describes), so another check stands
  beside it. Which criteria a scanner has rules for is its own list: the skill of the project's
  testing technology says what its scanner covers, and that holds over the marks here.
- **reflow,** **keyboard,** **language,** **snapshot:** the tests of those names.
- **style page:** the `design` skill's tests of the style page: each pair's contrast, and its
  screenshots, the focus ring among them.
- **form:** the tests of a form's stories (`ux` skill).
- **agent:** the agent's reading, at each change to a journey's pages.
- **person:** the pass at each milestone's end, with a screen reader and by eye (at 200%, with the
  text spacing set, turned, for colour and flashing). It goes through every journey whole; the
  mark is on the criteria it judges alone, or beside a scan.

## The criteria

| Criterion | Level | Its rule | What checks it |
| --- | --- | --- | --- |
| 1.1.1 Non-text Content | A | `ux` (The interface for people), `design` (Icons, images and the logo) | scan, agent |
| 1.2.1 Audio-only and Video-only (Prerecorded) | A | `accessibility` (Media and movement) | scan, agent |
| 1.2.2 Captions (Prerecorded) | A | `accessibility` (Media and movement) | scan, agent |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | A | `accessibility` (Media and movement) | agent |
| 1.2.4 Captions (Live) | AA | `accessibility` (Media and movement) | person |
| 1.2.5 Audio Description (Prerecorded) | AA | `accessibility` (Media and movement) | agent |
| 1.3.1 Info and Relationships | A | `ux` (The interface for people) | scan, snapshot, agent |
| 1.3.2 Meaningful Sequence | A | `accessibility` (Reading and seeing) | snapshot, agent |
| 1.3.3 Sensory Characteristics | A | `accessibility` (Reading and seeing) | agent |
| 1.3.4 Orientation | AA | `accessibility` (Reading and seeing) | scan, person |
| 1.3.5 Identify Input Purpose | AA | `accessibility` (Forms, time and signing in) | scan, agent |
| 1.4.1 Use of Color | A | `design` (What's seen of accessibility) | scan, person |
| 1.4.2 Audio Control | A | `accessibility` (Media and movement) | scan, person |
| 1.4.3 Contrast (Minimum) | AA | `design` (What's seen of accessibility) | style page, scan |
| 1.4.4 Resize Text | AA | `accessibility` (Reading and seeing) | scan, person |
| 1.4.5 Images of Text | AA | `accessibility` (Reading and seeing) | agent |
| 1.4.10 Reflow | AA | `accessibility` (Reading and seeing) | reflow |
| 1.4.11 Non-text Contrast | AA | `design` (What's seen of accessibility) | style page |
| 1.4.12 Text Spacing | AA | `accessibility` (Reading and seeing) | scan, person |
| 1.4.13 Content on Hover or Focus | AA | `accessibility` (Reading and seeing) | keyboard, person |
| 2.1.1 Keyboard | A | `ux` (The interface for people) | keyboard, scan |
| 2.1.2 No Keyboard Trap | A | `accessibility` (Keyboard and focus) | keyboard |
| 2.1.4 Character Key Shortcuts | A | `accessibility` (Keyboard and focus) | agent |
| 2.2.1 Timing Adjustable | A | `accessibility` (Forms, time and signing in) | scan, agent |
| 2.2.2 Pause, Stop, Hide | A | `accessibility` (Media and movement) | scan, person |
| 2.3.1 Three Flashes or Below Threshold | A | `accessibility` (Media and movement) | person |
| 2.4.1 Bypass Blocks | A | `accessibility` (Keyboard and focus) | scan, keyboard |
| 2.4.2 Page Titled | A | `accessibility` (Finding the way) | scan, agent |
| 2.4.3 Focus Order | A | `accessibility` (Keyboard and focus) | keyboard, person |
| 2.4.4 Link Purpose (In Context) | A | `ux` (The interface for people) | scan, agent |
| 2.4.5 Multiple Ways | AA | `accessibility` (Finding the way) | agent |
| 2.4.6 Headings and Labels | AA | `accessibility` (Finding the way) | agent |
| 2.4.7 Focus Visible | AA | `design` (What's seen of accessibility) | style page, keyboard |
| 2.4.11 Focus Not Obscured (Minimum) | AA | `accessibility` (Keyboard and focus) | keyboard |
| 2.5.1 Pointer Gestures | A | `accessibility` (Pointer) | agent |
| 2.5.2 Pointer Cancellation | A | `accessibility` (Pointer) | agent |
| 2.5.3 Label in Name | A | `accessibility` (Pointer) | scan, snapshot |
| 2.5.4 Motion Actuation | A | `accessibility` (Pointer) | agent |
| 2.5.7 Dragging Movements | AA | `accessibility` (Pointer) | agent |
| 2.5.8 Target Size (Minimum) | AA | `accessibility` (Pointer) | scan, person |
| 3.1.1 Language of Page | A | `accessibility` (Reading and seeing) | language, scan |
| 3.1.2 Language of Parts | AA | `accessibility` (Reading and seeing) | scan, agent |
| 3.2.1 On Focus | A | `accessibility` (Keyboard and focus) | keyboard |
| 3.2.2 On Input | A | `accessibility` (Keyboard and focus) | agent, person |
| 3.2.3 Consistent Navigation | AA | `accessibility` (Finding the way) | snapshot, agent |
| 3.2.4 Consistent Identification | AA | `accessibility` (Finding the way) | snapshot, agent |
| 3.2.6 Consistent Help | A | `accessibility` (Finding the way) | snapshot, agent |
| 3.3.1 Error Identification | A | `ux` (The interface for people) | form |
| 3.3.2 Labels or Instructions | A | `ux` (The interface for people) | scan, form |
| 3.3.3 Error Suggestion | AA | `accessibility` (Forms, time and signing in) | form, agent |
| 3.3.4 Error Prevention (Legal, Financial, Data) | AA | `accessibility` (Forms, time and signing in) | agent |
| 3.3.7 Redundant Entry | A | `accessibility` (Forms, time and signing in) | agent |
| 3.3.8 Accessible Authentication (Minimum) | AA | `accessibility` (Forms, time and signing in) | agent |
| 4.1.1 Parsing | Removed | The standard calls it obsolete and removed: no rule | None |
| 4.1.2 Name, Role, Value | A | `ux` (The interface for people) | scan, snapshot |
| 4.1.3 Status Messages | AA | `accessibility` (Forms, time and signing in) | snapshot, person |
