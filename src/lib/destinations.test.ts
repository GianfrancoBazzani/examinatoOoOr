import { expect, test } from "vitest";
import { DESTINATIONS, isActive } from "@/lib/destinations";

test("the destinations are Exams, Leaderboard, Profile", () => {
  expect(DESTINATIONS.map((d) => d.label)).toEqual(["Exams", "Leaderboard", "Profile"]);
  expect(DESTINATIONS.map((d) => d.href)).toEqual(["/exams", "/leaderboard", "/profile"]);
});

test("a destination is active on its path", () => {
  expect(isActive("/exams", "/exams")).toBe(true);
});

test("a destination is active on a path below it", () => {
  expect(isActive("/exams/42", "/exams")).toBe(true);
  expect(isActive("/exams/", "/exams")).toBe(true);
});

test("a path that only starts with the same letters is not active", () => {
  expect(isActive("/examsfoo", "/exams")).toBe(false);
});

test("a different destination is not active", () => {
  expect(isActive("/profile", "/exams")).toBe(false);
});
