import { expect, test } from "vitest";
import { percentFloor } from "@/lib/exam/score";

test("the percent rounds down", () => {
  expect(percentFloor(599, 1000)).toBe(59);
  expect(percentFloor(2, 3)).toBe(66);
  expect(percentFloor(0, 3)).toBe(0);
});

test("only a full score gives 100", () => {
  expect(percentFloor(999, 1000)).toBe(99);
  expect(percentFloor(1000, 1000)).toBe(100);
});
