export type RngState = [number, number, number, number];

/**
 * 128 bits of state, so nobody can recover the deck or the roles by trying
 * every seed against what they can see.
 */
export function createRng(seed?: string): RngState {
  if (seed === undefined) {
    const [a, b, c, d] = crypto.getRandomValues(new Uint32Array(4));
    return [a!, b!, c!, d!];
  }
  // cyrb128 string hash
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < seed.length; i++) {
    const k = seed.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  const rng: RngState = [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
  for (let i = 0; i < 15; i++) next(rng);
  return rng;
}

/** sfc32. Advances `rng` in place and returns a number in [0, 1). */
function next(rng: RngState): number {
  const [a, b, c, d] = rng;
  const t = (((a + b) | 0) + d) | 0;
  rng[0] = (b ^ (b >>> 9)) >>> 0;
  rng[1] = (c + (c << 3)) >>> 0;
  rng[2] = (((c << 21) | (c >>> 11)) + t) >>> 0;
  rng[3] = (d + 1) >>> 0;
  return (t >>> 0) / 4294967296;
}

export function randomInt(rng: RngState, max: number): number {
  return Math.floor(next(rng) * max);
}

/** Returns a shuffled copy. Advances `rng` in place. */
export function shuffle<T>(rng: RngState, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
