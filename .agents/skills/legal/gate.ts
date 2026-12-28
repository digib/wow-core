// The `legal` skill's gate, which the check's runner and the gate load where the skill is taken
// (.wow/scripts/gates.ts): each legal reference with its source, in what's staged at a commit, in what
// the branch adds and in a body for GitHub (legal-check.ts).
import type { SkillGate } from '../../../.wow/scripts/gates.ts';
import { body, since, staged } from './legal-check.ts';

export default { commit: staged, branch: () => since(), body } satisfies SkillGate;
