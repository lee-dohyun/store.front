import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// notFound() 는 Next 가 특수 에러를 던져 404 로 바꾼다. 테스트에선 표식 에러로 바꿔 호출 여부만 본다.
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("../api", () => ({ getNotice: vi.fn() }));

import { getNotice } from "../api";
import NoticeDetailPage, { generateMetadata } from "./page";

const params = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.mocked(getNotice).mockReset();
});

describe("app/notices/[id]/page.tsx", () => {
  // store.front#117 — 예전엔 안내 화면을 200 으로 내보내 soft 404 였다.
  it("없는 공지는 notFound() 로 404 를 낸다", async () => {
    vi.mocked(getNotice).mockResolvedValue(null);
    await expect(NoticeDetailPage(params("999"))).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(generateMetadata(params("999"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("조회 장애는 404 로 바꾸지 않고 그대로 던진다", async () => {
    vi.mocked(getNotice).mockImplementation(async () => {
      throw new Error("503");
    });
    await expect(NoticeDetailPage(params("9"))).rejects.toThrow("503");
  });

  it("제목·canonical 을 내고, 본문의 HTML 은 글자 그대로 보여 준다", async () => {
    vi.mocked(getNotice).mockResolvedValue({
      publicId: "9",
      category: "MAINTENANCE",
      title: "점검 안내",
      postedOn: "2026-12-22",
      body: "첫 줄\n<img src=x onerror=alert(1)>",
    });
    expect((await generateMetadata(params("9"))).alternates?.canonical).toContain("/notices/9");

    const { container } = render(await NoticeDetailPage(params("9")));
    expect(screen.getByRole("heading", { name: "점검 안내" })).toBeInTheDocument();
    expect(screen.getByText("점검")).toBeInTheDocument();
    expect(screen.getByText(/<img src=x onerror/)).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });
});
