import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// notFound() 는 Next 가 특수 에러를 던져 404 로 바꾼다. 테스트에선 표식 에러로 바꿔 호출 여부만 본다.
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import NoticeDetailPage from "./page";
import { getNotices } from "../data";

const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("app/notices/[id]/page.tsx", () => {
  // store.front#117 — 예전엔 안내 화면을 200 으로 내보내 soft 404 였다.
  it.each(["999", "abc", "0"])("없는 공지(%s)는 notFound() 로 404 를 낸다", async (id) => {
    await expect(NoticeDetailPage(params(id))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("있는 공지는 제목을 렌더링한다", async () => {
    const notice = getNotices()[0];
    render(await NoticeDetailPage(params(String(notice.id))));
    expect(screen.getByRole("heading", { name: notice.title })).toBeInTheDocument();
  });
});
