# Every criterion's check

The success criteria of WCAG 2.2 at levels A and AA: 31 and 24, 55 in all, each with what checks it
and where the core adds to it, if anywhere: a skill and its section, or none. Source: Web Content
Accessibility Guidelines (WCAG) 2.2, W3C Recommendation of 12 December 2024,
<https://www.w3.org/TR/2024/REC-WCAG22-20241212/>, each criterion read in wow with the skill's reader
(`wcag.ts`), each row's Source giving the day it was read and the address of the criterion in it.
What each criterion asks is read with the reader too, never from this table or from a skill. A test
in wow refuses a criterion of the standard's that's missing here, or one whose source has no reading
on record.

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
- **person:** the pass at each milestone's end, with a screen reader and by eye (What a test can't
  judge). It goes through every journey whole; the
  mark is on the criteria it judges alone, or beside a scan.

## The criteria

| Criterion | Level | What checks it | The core adds | Source |
| --- | --- | --- | --- | --- |
| 1.1.1 Non-text Content | A | scan, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#non-text-content> |
| 1.2.1 Audio-only and Video-only (Prerecorded) | A | scan, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#audio-only-and-video-only-prerecorded> |
| 1.2.2 Captions (Prerecorded) | A | scan, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#captions-prerecorded> |
| 1.2.3 Audio Description or Media Alternative (Prerecorded) | A | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#audio-description-or-media-alternative-prerecorded> |
| 1.2.4 Captions (Live) | AA | person | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#captions-live> |
| 1.2.5 Audio Description (Prerecorded) | AA | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#audio-description-prerecorded> |
| 1.3.1 Info and Relationships | A | scan, snapshot, agent | `ux` (The interface for people) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#info-and-relationships> |
| 1.3.2 Meaningful Sequence | A | snapshot, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#meaningful-sequence> |
| 1.3.3 Sensory Characteristics | A | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#sensory-characteristics> |
| 1.3.4 Orientation | AA | scan, person | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#orientation> |
| 1.3.5 Identify Input Purpose | AA | scan, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#identify-input-purpose> |
| 1.4.1 Use of Color | A | scan, person | `design` (What's seen of accessibility) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#use-of-color> |
| 1.4.2 Audio Control | A | scan, person | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#audio-control> |
| 1.4.3 Contrast (Minimum) | AA | style page, scan | `design` (What's seen of accessibility) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#contrast-minimum> |
| 1.4.4 Resize Text | AA | scan, person | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#resize-text> |
| 1.4.5 Images of Text | AA | agent | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#images-of-text> |
| 1.4.10 Reflow | AA | reflow | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#reflow> |
| 1.4.11 Non-text Contrast | AA | style page | `design` (What's seen of accessibility) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#non-text-contrast> |
| 1.4.12 Text Spacing | AA | scan, person | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#text-spacing> |
| 1.4.13 Content on Hover or Focus | AA | keyboard, person | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#content-on-hover-or-focus> |
| 2.1.1 Keyboard | A | keyboard, scan | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#keyboard> |
| 2.1.2 No Keyboard Trap | A | keyboard | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#no-keyboard-trap> |
| 2.1.4 Character Key Shortcuts | A | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#character-key-shortcuts> |
| 2.2.1 Timing Adjustable | A | scan, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#timing-adjustable> |
| 2.2.2 Pause, Stop, Hide | A | scan, person | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#pause-stop-hide> |
| 2.3.1 Three Flashes or Below Threshold | A | person | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#three-flashes-or-below-threshold> |
| 2.4.1 Bypass Blocks | A | scan, keyboard | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#bypass-blocks> |
| 2.4.2 Page Titled | A | scan, agent | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#page-titled> |
| 2.4.3 Focus Order | A | keyboard, person | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#focus-order> |
| 2.4.4 Link Purpose (In Context) | A | scan, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#link-purpose-in-context> |
| 2.4.5 Multiple Ways | AA | agent | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#multiple-ways> |
| 2.4.6 Headings and Labels | AA | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#headings-and-labels> |
| 2.4.7 Focus Visible | AA | style page, keyboard | `design` (What's seen of accessibility) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#focus-visible> |
| 2.4.11 Focus Not Obscured (Minimum) | AA | keyboard | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#focus-not-obscured-minimum> |
| 2.5.1 Pointer Gestures | A | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#pointer-gestures> |
| 2.5.2 Pointer Cancellation | A | agent | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#pointer-cancellation> |
| 2.5.3 Label in Name | A | scan, snapshot | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#label-in-name> |
| 2.5.4 Motion Actuation | A | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#motion-actuation> |
| 2.5.7 Dragging Movements | AA | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#dragging-movements> |
| 2.5.8 Target Size (Minimum) | AA | scan, person | `design` (What's seen of accessibility) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#target-size-minimum> |
| 3.1.1 Language of Page | A | language, scan | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#language-of-page> |
| 3.1.2 Language of Parts | AA | scan, agent | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#language-of-parts> |
| 3.2.1 On Focus | A | keyboard | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#on-focus> |
| 3.2.2 On Input | A | agent, person | `accessibility` (What the core adds) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#on-input> |
| 3.2.3 Consistent Navigation | AA | snapshot, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#consistent-navigation> |
| 3.2.4 Consistent Identification | AA | snapshot, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#consistent-identification> |
| 3.2.6 Consistent Help | A | snapshot, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#consistent-help> |
| 3.3.1 Error Identification | A | form | `ux` (The interface for people) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#error-identification> |
| 3.3.2 Labels or Instructions | A | scan, form | `ux` (The interface for people) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#labels-or-instructions> |
| 3.3.3 Error Suggestion | AA | form, agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#error-suggestion> |
| 3.3.4 Error Prevention (Legal, Financial, Data) | AA | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#error-prevention-legal-financial-data> |
| 3.3.7 Redundant Entry | A | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#redundant-entry> |
| 3.3.8 Accessible Authentication (Minimum) | AA | agent | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#accessible-authentication-minimum> |
| 4.1.1 Parsing | Removed | none | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#parsing> |
| 4.1.2 Name, Role, Value | A | scan, snapshot | `ux` (The interface for people) | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#name-role-value> |
| 4.1.3 Status Messages | AA | snapshot, person | none | read 2026-12-29, <https://www.w3.org/TR/2024/REC-WCAG22-20241212/#status-messages> |
