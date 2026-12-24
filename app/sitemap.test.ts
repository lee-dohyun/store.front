import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/notices/api", () => ({ getNotices: vi.fn() }));

import { getNotices } from "@/app/notices/api";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("대표 호스트의 공개 페이지와 공지 상세를 담고 비공개 화면은 뺀다", async () => {
    vi.mocked(getNotices).mockResolvedValue([
      { publicId: "9", category: "NOTICE", title: "공지", postedOn: "2026-08-20" },
    ]);
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.every((u) => u.startsWith("https://www.posselect.com/"))).toBe(true);
    expect(urls).toContain("https://www.posselect.com/");
    expect(urls).toContain("https://www.posselect.com/faq");
    expect(urls).toContain("https://www.posselect.com/guide");
    expect(urls).toHaveLength(new Set(urls).size);
    expect(entries.find((e) => e.url.endsWith("/notices/9"))?.lastModified).toBe("2026-08-20");
    expect(urls.some((u) => u.includes("/profile") || u.includes("/api") || u.includes("/health"))).toBe(false);
  });

  it("공지를 못 읽으면 공지가 빠진 사이트맵을 내지 않고 던진다", async () => {
    vi.mocked(getNotices).mockRejectedValue(new Error("503"));
    await expect(sitemap()).rejects.toThrow("503");
  });
});
