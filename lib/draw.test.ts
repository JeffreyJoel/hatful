import { test } from "node:test";
import assert from "node:assert/strict";
import { breaksRule, drawLoop, shuffle } from "./draw.ts";

test("shuffle keeps every item exactly once and leaves the input alone", () => {
  const input = Array.from({ length: 40 }, (_, i) => `m${i}`);
  const copy = [...input];
  const out = shuffle(input);
  assert.deepEqual([...out].sort(), [...input].sort());
  assert.deepEqual(input, copy);
});

test("shuffle walks Fisher–Yates: one draw per position, bound shrinking from n", () => {
  const bounds: number[] = [];
  shuffle(["a", "b", "c", "d"], (max) => (bounds.push(max), 0));
  assert.deepEqual(bounds, [4, 3, 2]);
});

test("every ordering of 4 is roughly equally likely", () => {
  const counts = new Map<string, number>();
  const runs = 48_000;
  for (let i = 0; i < runs; i++) {
    const key = shuffle(["a", "b", "c", "d"]).join("");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  assert.equal(counts.size, 24);
  // Expected 2000 each; 5 standard deviations is about ±220.
  for (const [order, n] of counts) assert.ok(Math.abs(n - 2000) < 250, `${order}: ${n}`);
});

test("drawLoop respects house rules in both directions", () => {
  const ids = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const rules = [["a", "b"], ["c", "d"], ["e", "f"]] as const;
  const set = new Set(["a|b", "c|d", "e|f"]);
  for (let i = 0; i < 500; i++) {
    const order = drawLoop(ids, rules);
    assert.ok(order);
    assert.equal(breaksRule(order, set), false);
  }
});

test("drawLoop gives up on impossible rules", () => {
  // With 3 people everyone sits next to everyone, so any rule is impossible.
  assert.equal(drawLoop(["a", "b", "c"], [["b", "a"]]), null);
});

test("breaksRule checks the wrap from last to first", () => {
  assert.equal(breaksRule(["a", "b", "c"], new Set(["a|c"])), true);
  assert.equal(breaksRule(["a", "b", "c", "d"], new Set(["a|c"])), false);
});
