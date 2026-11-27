import { expect, test } from "vitest";
import { readChoice, resolveTheme } from "@/lib/theme";

test("a stored theme is kept", () => {
  expect(readChoice("dark")).toBe("dark");
  expect(readChoice("light")).toBe("light");
});

test("an unknown or missing value follows the device", () => {
  expect(readChoice("blue")).toBe("system");
  expect(readChoice(null)).toBe("system");
});

test("system follows the device setting", () => {
  expect(resolveTheme("system", true)).toBe("dark");
  expect(resolveTheme("system", false)).toBe("light");
});

test("a selected theme ignores the device setting", () => {
  expect(resolveTheme("light", true)).toBe("light");
});
