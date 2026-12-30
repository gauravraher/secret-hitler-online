// Per-address limits, so one person cannot use up the server for everyone else.
import type { IncomingMessage } from 'node:http';

export interface RateRule {
  max: number;
  windowMs: number;
}

export interface AddressLimits {
  /** Open connections. Generous, because a school or office can share one address. */
  connections: number;
  newConnections: RateRule;
  newRooms: RateRule;
  /** Wrong room codes, so nobody can hunt for other people's rooms. */
  failedJoins: RateRule;
  /** Wrong passcodes. Stricter, because everyone knows where the private room is. */
  wrongPasscodes: RateRule;
}

export const DEFAULT_ADDRESS_LIMITS: AddressLimits = {
  connections: 60,
  newConnections: { max: 240, windowMs: 60_000 },
  newRooms: { max: 20, windowMs: 10 * 60_000 },
  failedJoins: { max: 30, windowMs: 60_000 },
  wrongPasscodes: { max: 20, windowMs: 10 * 60_000 },
};

/** Counts events for each key in fixed windows. */
export class RateLimiter {
  readonly #counts = new Map<string, { count: number; resetAt: number }>();
  readonly #rule: RateRule;
  readonly #now: () => number;

  constructor(rule: RateRule, now: () => number = Date.now) {
    this.#rule = rule;
    this.#now = now;
  }

  isOver(key: string): boolean {
    const entry = this.#counts.get(key);
    return entry !== undefined && entry.resetAt > this.#now() && entry.count >= this.#rule.max;
  }

  add(key: string): void {
    const now = this.#now();
    const entry = this.#counts.get(key);
    if (!entry || entry.resetAt <= now) {
      this.#counts.set(key, { count: 1, resetAt: now + this.#rule.windowMs });
    } else {
      entry.count += 1;
    }
  }

  /** Forget windows that have ended, so memory does not grow with every visitor. */
  sweep(): void {
    const now = this.#now();
    for (const [key, entry] of this.#counts) if (entry.resetAt <= now) this.#counts.delete(key);
  }
}

/**
 * Who is calling. Behind Render, every request comes from its proxy, which puts the real address
 * in CF-Connecting-IP and overwrites any value a visitor sends. Elsewhere that header could be
 * forged, so it is used only when told to.
 */
export function addressOf(req: IncomingMessage, trustProxy: boolean): string {
  const header = req.headers['cf-connecting-ip'];
  const address = (trustProxy && typeof header === 'string' && header) || req.socket.remoteAddress || '';
  // One home or phone usually has a whole IPv6 /64 to itself.
  return address.includes(':') && !address.includes('.')
    ? expandIpv6(address).slice(0, 4).join(':')
    : address;
}

function expandIpv6(address: string): string[] {
  const [head = '', tail = ''] = address.toLowerCase().split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const zeros = Array.from({ length: Math.max(0, 8 - left.length - right.length) }, () => '0');
  return [...left, ...zeros, ...right].map((part) => part.replace(/^0+(?=.)/, ''));
}
