import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { buildFaqJsonLd, type Faq } from "./data";
import FaqList from "./FaqList";

afterEach(cleanup);

const faqData: Faq[] = [
  { publicId: "a", category: "DELIVERY", question: "배송지를 변경할 수 있나요?", answer: "마이페이지 > 주문 상세의 '취소'에서\n취소하세요." },
  { publicId: "b", category: "MEMBER", question: "탈퇴는 어떻게 하나요?", answer: "<b>마이페이지</b>에서 하세요." },
];

describe("FAQ 서버 렌더(store.front#104)", () => {
  it("스크립트 없이 받은 HTML 에 모든 답변 문구가 들어 있다", () => {
    // 크롤러가 받는 HTML 은 > ' 등을 엔티티로 바꿔 싣는다 — 원문과 비교하려고 되돌린다.
    const html = renderToString(<FaqList faqs={faqData} />)
      .replace(/&gt;/g, ">")
      .replace(/&lt;/g, "<")
      .replace(/&#x27;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&");
    for (const faq of faqData) {
      expect(html).toContain(faq.answer);
      expect(html).toContain(faq.question);
    }
  });

  it("답변은 접힌 <details> 안에 렌더된다", () => {
    const { container } = render(<FaqList faqs={faqData} />);
    const items = container.querySelectorAll("details.faq-item");
    expect(items).toHaveLength(faqData.length);
    items.forEach((d) => expect(d.hasAttribute("open")).toBe(false));
    expect(screen.getByText(faqData[0].question)).toBeTruthy();
  });

  it("글이 있는 분류만 필터로 보이고, 고르면 그 분류만 남는다", () => {
    render(<FaqList faqs={faqData} />);
    expect(screen.queryByLabelText("주문/결제")).toBeNull();
    fireEvent.click(screen.getByLabelText("회원"));
    expect(screen.queryByText(faqData[0].question)).toBeNull();
    expect(screen.getByText(faqData[1].question)).toBeTruthy();
  });

  it("키워드 검색이 카테고리 필터와 함께 동작하고 질문·답변을 모두 검색한다", () => {
    render(<FaqList faqs={faqData} />);
    const input = screen.getByRole("searchbox", { name: "자주 묻는 질문 검색" });

    // 답변 본문 키워드 검색
    fireEvent.change(input, { target: { value: "취소" } });
    expect(screen.getByText(faqData[0].question)).toBeTruthy();
    expect(screen.queryByText(faqData[1].question)).toBeNull();

    // 카테고리 필터와 AND 결합 -> 일치 없음
    fireEvent.click(screen.getByLabelText("회원"));
    expect(screen.queryByText(faqData[0].question)).toBeNull();
    expect(screen.getByText("검색 조건에 맞는 질문이 없습니다.")).toBeTruthy();

    // 검색어 변경 -> 회원 분류 내 일치 항목 표시
    fireEvent.change(input, { target: { value: "탈퇴" } });
    expect(screen.getByText(faqData[1].question)).toBeTruthy();
  });
});

describe("buildFaqJsonLd", () => {
  it("화면과 같은 질문·답변을 그대로 싣는다", () => {
    const ld = buildFaqJsonLd(faqData);
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.mainEntity).toHaveLength(faqData.length);
    ld.mainEntity.forEach((q, i) => {
      expect(q.name).toBe(faqData[i].question);
      expect(q.acceptedAnswer.text).toBe(faqData[i].answer);
    });
  });
});
