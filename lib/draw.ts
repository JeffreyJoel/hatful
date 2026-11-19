import { randomInt } from "node:crypto";

// Upper bound is exclusive, as in crypto.randomInt. Swappable so tests can be deterministic.
export type RandomInt = (max: number) => number;

const secureRandomInt: RandomInt = (max) => randomInt(max);

// Fisher–Yates: every ordering is equally likely. Returns a new array.
export function shuffle<T>(items: readonly T[], random: RandomInt = secureRandomInt): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

// Does the loop order[0] → order[1] → … → order[0] break any rule?
export function breaksRule(order: readonly string[], rules: ReadonlySet<string>): boolean {
  return order.some((giver, i) => rules.has(pairKey(giver, order[(i + 1) % order.length])));
}

// One loop through everyone that respects the house rules, or null after `attempts`
// shuffles. Each person gives to the next; the last gives to the first.
export function drawLoop(
  memberIds: readonly string[],
  exclusions: readonly (readonly [string, string])[],
  { attempts = 200, random = secureRandomInt }: { attempts?: number; random?: RandomInt } = {},
): string[] | null {
  const rules = new Set(exclusions.map(([a, b]) => pairKey(a, b)));
  for (let i = 0; i < attempts; i++) {
    const order = shuffle(memberIds, random);
    if (!breaksRule(order, rules)) return order;
  }
  return null;
}
