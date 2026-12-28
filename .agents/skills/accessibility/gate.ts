// The `accessibility` skill's gate, which the check's runner and the gate load where the skill is taken
// (.wow/scripts/gates.ts): each source of WCAG's marked read with its reading on record, in what's staged
// at a commit, in what the branch adds and in a body for GitHub (wcag-check.ts).
import type { SkillGate } from '../../../.wow/scripts/gates.ts';
import { body, since, staged } from './wcag-check.ts';

export default { commit: staged, branch: () => since(), body } satisfies SkillGate;
