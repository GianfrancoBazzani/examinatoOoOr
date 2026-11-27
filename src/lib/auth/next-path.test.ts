import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/next-path";

const origin = "https://app.example";

describe("safeNextPath", () => {
  it("accepts a path of the app", () => {
    expect(safeNextPath("/exams/biology-unit-3?x=1#top", origin)).toBe(
      "/exams/biology-unit-3?x=1#top",
    );
  });

  it("refuses a different origin", () => {
    expect(safeNextPath("https://evil.example/exams", origin)).toBe("/exams");
  });

  it("refuses a path that starts with two slashes", () => {
    expect(safeNextPath("//evil.example", origin)).toBe("/exams");
  });

  it("refuses a backslash", () => {
    expect(safeNextPath("/\\evil.example", origin)).toBe("/exams");
    expect(safeNextPath("/exams\\x", origin)).toBe("/exams");
  });

  it("refuses a control character", () => {
    expect(safeNextPath("/exams\n", origin)).toBe("/exams");
    expect(safeNextPath("/ex\tams", origin)).toBe("/exams");
  });

  it("refuses a path that becomes two slashes after normalization", () => {
    expect(safeNextPath("/.//evil.example", origin)).toBe("/exams");
    expect(safeNextPath("/..//evil.example", origin)).toBe("/exams");
    expect(safeNextPath("/a/..//evil.example", origin)).toBe("/exams");
    expect(safeNextPath("/%2e//evil.example", origin)).toBe("/exams");
    expect(safeNextPath("/%2E%2E//evil.example/x?y#z", origin)).toBe("/exams");
  });

  it("refuses a value that is not a path", () => {
    expect(safeNextPath("exams", origin)).toBe("/exams");
    expect(safeNextPath("", origin)).toBe("/exams");
    expect(safeNextPath(null, origin)).toBe("/exams");
  });
});
