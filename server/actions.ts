// Turns untrusted JSON into a rules engine action, copying only the fields we know.
import type { Action } from '../src/engine/index.ts';

export function parseAction(raw: unknown): Action | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const a = raw as Record<string, unknown>;
  switch (a.type) {
    case 'nominate':
    case 'investigate':
    case 'specialElection':
    case 'execute':
      return typeof a.targetId === 'string' ? { type: a.type, targetId: a.targetId } : null;
    case 'vote':
      return typeof a.ja === 'boolean' ? { type: 'vote', ja: a.ja } : null;
    case 'presidentDiscard':
    case 'chancellorDiscard':
      return Number.isInteger(a.index) ? { type: a.type, index: a.index as number } : null;
    case 'answerVeto':
      return typeof a.accept === 'boolean' ? { type: 'answerVeto', accept: a.accept } : null;
    case 'proposeVeto':
    case 'acknowledge':
      return { type: a.type };
    default:
      return null;
  }
}
