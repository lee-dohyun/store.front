import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserGuide } from "@/lib/guides";
import GuideList from "./GuideList";

let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams,
}));

const SAMPLE_GUIDES: UserGuide[] = [
  {
    slug: "browse-main-page",
    repo: "store.front",
    fileName: "browse-main-page.md",
    audience: "customer",
    title: "메인 페이지에서 상품 찾기 사용 설명서",
    target: "고객",
    screenUrl: "https://www.posselect.com",
    permission: "없음",
    lastVerified: "2026-10-02 운영 확인",
    relatedIssue: "",
    summary: "메인 페이지에서 분류를 눌러 상품을 찾습니다.",
    bodyMarkdown: "## 1. 이 기능으로 할 수 있는 일\n분류 칸과 찜 하트를 씁니다.",
  },
  {
    slug: "partner-product-registration",
    repo: "partner.front",
    fileName: "product-registration.md",
    audience: "partner",
    title: "상품 등록하고 검수 받기 사용 설명서",
    target: "판매 파트너",
    screenUrl: "https://partner.posselect.com",
    permission: "파트너 계정",
    lastVerified: "(미확인)",
    relatedIssue: "",
    summary: "파트너센터에서 상품을 등록하고 검수를 요청합니다.",
    bodyMarkdown: "## 1. 이 기능으로 할 수 있는 일\n상품 등록과 판매 정책을 저장합니다.",
  },
];

describe("GuideList", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
  });

  it("전체 탭에서 고객·판매 파트너 설명서를 모두 보여주고 탭 필터와 검색이 동작한다", () => {
    render(<GuideList guides={SAMPLE_GUIDES} />);

    expect(screen.getByText("메인 페이지에서 상품 찾기 사용 설명서")).toBeInTheDocument();
    expect(screen.getByText("상품 등록하고 검수 받기 사용 설명서")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "판매 파트너 안내 (1)" }));
    expect(screen.queryByText("메인 페이지에서 상품 찾기 사용 설명서")).not.toBeInTheDocument();
    expect(screen.getByText("상품 등록하고 검수 받기 사용 설명서")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "전체 (2)" }));
    fireEvent.change(screen.getByLabelText("설명서 검색"), { target: { value: "찜 하트" } });
    expect(screen.getByText("메인 페이지에서 상품 찾기 사용 설명서")).toBeInTheDocument();
    expect(screen.queryByText("상품 등록하고 검수 받기 사용 설명서")).not.toBeInTheDocument();
  });

  it("audience=partner 쿼리가 있으면 판매 파트너 안내 탭으로 시작한다", () => {
    mockSearchParams = new URLSearchParams("audience=partner");
    render(<GuideList guides={SAMPLE_GUIDES} />);

    expect(screen.getByRole("tab", { name: "판매 파트너 안내 (1)" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.queryByText("메인 페이지에서 상품 찾기 사용 설명서")).not.toBeInTheDocument();
    expect(screen.getByText("상품 등록하고 검수 받기 사용 설명서")).toBeInTheDocument();
  });
});
