import { expect, test } from "vitest";
import { bearerMatches } from "@/lib/bearer";

const token = "a".repeat(64);

test("a correct token passes", () => {
  expect(bearerMatches("Bearer " + token, token, 32)).toBe(true);
});

test("an incorrect token does not pass", () => {
  expect(bearerMatches("Bearer " + "b".repeat(64), token, 32)).toBe(false);
});

test("a variable that is not set does not pass", () => {
  expect(bearerMatches("Bearer undefined", undefined, 32)).toBe(false);
  expect(bearerMatches("Bearer ", undefined, 32)).toBe(false);
  expect(bearerMatches("Bearer ", "", 32)).toBe(false);
});

test("a short secret does not pass", () => {
  expect(bearerMatches("Bearer short", "short", 32)).toBe(false);
});

test("a missing header or a different scheme does not pass", () => {
  expect(bearerMatches(null, token, 32)).toBe(false);
  expect(bearerMatches("Basic " + token, token, 32)).toBe(false);
});
