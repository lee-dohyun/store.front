import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/notices/api", () => ({ getNotices: vi.fn() }));
vi.mock("@/lib/guides", () => ({ getPublicGuides: vi.fn() }));

import { getNotices } from "@/app/notices/api";
import { getPublicGuides, type UserGuide } from "@/lib/guides";
import sitemap from "./sitemap";

const sampleGuide: UserGuide = {
  slug: "browse-main-page",
  repo: "store.front",
  fileName: "browse-main-page.md",
  audience: "customer",
  title: "메인 페이지에서 상품 찾기",
  target: "고객",
  screenUrl: "https://home.posselect.com",
  permission: "없음",
  lastVerified: "2026-12-25",
  relatedIssue: "",
  summary: "",
  bodyMarkdown: "",
};

describe("sitemap", () => {
  it("대표 호스트의 공개 페이지, 공지 상세, 개별 가이드를 담고 비공개 화면은 뺀다", async () => {
    vi.mocked(getNotices).mockResolvedValue([
      { publicId: "9", category: "NOTICE", title: "공지", postedOn: "2026-08-20" },
    ]);
    vi.mocked(getPublicGuides).mockResolvedValue([
      sampleGuide,
      { ...sampleGuide, slug: "partner-register-product", audience: "partner" },
    ]);
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.every((u) => u.startsWith("https://www.posselect.com/"))).toBe(true);
    expect(urls).toContain("https://www.posselect.com/");
    expect(urls).toContain("https://www.posselect.com/faq");
    expect(urls).toContain("https://www.posselect.com/guide");
    expect(urls).toContain("https://www.posselect.com/guide/browse-main-page");
    expect(urls).toContain("https://www.posselect.com/guide/partner-register-product");
    expect(urls).toHaveLength(new Set(urls).size);
    expect(entries.find((e) => e.url.endsWith("/notices/9"))?.lastModified).toBe("2026-08-20");
    expect(urls.some((u) => u.includes("/profile") || u.includes("/api") || u.includes("/health"))).toBe(false);
  });

  it("공지를 못 읽으면 공지가 빠진 사이트맵을 내지 않고 던진다", async () => {
    vi.mocked(getNotices).mockRejectedValue(new Error("503"));
    vi.mocked(getPublicGuides).mockResolvedValue([]);
    await expect(sitemap()).rejects.toThrow("503");
  });
});
