import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import FontPage from "./page";

it("links to a download that exists in public/", () => {
  render(<FontPage />);
  const href = screen.getByRole("link", { name: /글꼴 내려받기/ }).getAttribute("href")!;
  expect(fs.existsSync(path.join(process.cwd(), "public", href))).toBe(true);
});
