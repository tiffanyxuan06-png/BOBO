import { expect, test } from "bun:test";
import { billedMs } from "./budget";

const IDLE = 60_000;

test("asleep worker: call time + idle tail", () => {
  expect(billedMs(10_000, 12_000, 0, IDLE)).toBe(2_000 + IDLE);
});

test("awake worker: only the time past the current idle tail", () => {
  // awake until 72 000; a call 15 000–16 000 pushes the tail to 76 000 → 4 000 more.
  expect(billedMs(15_000, 16_000, 72_000, IDLE)).toBe(4_000);
});

test("awake worker never bills a negative amount", () => {
  expect(billedMs(15_000, 16_000, 200_000, IDLE)).toBe(0);
});
