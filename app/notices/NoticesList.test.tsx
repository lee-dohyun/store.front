import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NoticeSummary } from "./data";

const replaceMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
  usePathname: () => "/notices",
  useSearchParams: () => currentSearchParams,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import NoticesList from "./NoticesList";

function makeNotices(count: number): NoticeSummary[] {
  const categories: NoticeSummary["category"][] = ["NOTICE", "EVENT", "MAINTENANCE"];
  return Array.from({ length: count }, (_, idx) => ({
    publicId: `n-${idx + 1}`,
    category: categories[idx % categories.length],
    title: `공지 제목 ${idx + 1}`,
    postedOn: "2026-12-20",
  }));
}

beforeEach(() => {
  replaceMock.mockClear();
  currentSearchParams = new URLSearchParams();
});

afterEach(cleanup);

describe("NoticesList", () => {
  it("shows 10 notices per page and renders category tabs (전체/공지/이벤트/점검)", () => {
    render(<NoticesList notices={makeNotices(12)} />);

    expect(screen.getByLabelText("전체")).toBeInTheDocument();
    expect(screen.getByLabelText("공지")).toBeInTheDocument();
    expect(screen.getByLabelText("이벤트")).toBeInTheDocument();
    expect(screen.getByLabelText("점검")).toBeInTheDocument();

    expect(screen.getByText("공지 제목 1")).toBeInTheDocument();
    expect(screen.getByText("공지 제목 10")).toBeInTheDocument();
    expect(screen.queryByText("공지 제목 11")).not.toBeInTheDocument();
  });

  it("reads initial page from URL ?page= and updates URL on pagination click", () => {
    currentSearchParams = new URLSearchParams("page=2");
    render(<NoticesList notices={makeNotices(12)} />);

    expect(screen.getByText("공지 제목 11")).toBeInTheDocument();
    expect(screen.queryByText("공지 제목 1")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "1" }));
    expect(replaceMock).toHaveBeenCalledWith("/notices", { scroll: false });

    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(replaceMock).toHaveBeenCalledWith("/notices?page=2", { scroll: false });
  });

  it("filters notices by category tab and keyword search, resetting ?page= to 1", () => {
    currentSearchParams = new URLSearchParams("page=2");
    const sample: NoticeSummary[] = [
      ...makeNotices(10),
      { publicId: "ev-special", category: "EVENT", title: "연말 할인 이벤트 안내", postedOn: "2026-12-25" },
      { publicId: "mnt-special", category: "MAINTENANCE", title: "새벽 서버 점검 공지", postedOn: "2026-12-25" },
    ];
    render(<NoticesList notices={sample} />);

    fireEvent.click(screen.getByLabelText("이벤트"));
    expect(replaceMock).toHaveBeenCalledWith("/notices", { scroll: false });
    expect(screen.getByText("연말 할인 이벤트 안내")).toBeInTheDocument();
    expect(screen.queryByText("새벽 서버 점검 공지")).not.toBeInTheDocument();

    const searchInput = screen.getByRole("searchbox", { name: "공지사항 검색" });
    fireEvent.change(searchInput, { target: { value: "연말" } });
    expect(screen.getByText("연말 할인 이벤트 안내")).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "없는키워드" } });
    expect(screen.getByText("검색 조건에 맞는 공지사항이 없습니다.")).toBeInTheDocument();
  });

  it("shows empty message when there are no notices at all", () => {
    render(<NoticesList notices={[]} />);
    expect(screen.getByText("등록된 공지사항이 없습니다.")).toBeInTheDocument();
  });
});
