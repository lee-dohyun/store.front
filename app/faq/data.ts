/**
 * FAQ. 직원이 admin.posselect.com 에서 쓰고 auth.api 가 저장한다(gateway#417).
 * 화면(FaqList)과 구조화 데이터(FAQPage JSON-LD)는 한 번 읽은 같은 목록을 쓴다(store.front#104) —
 * 둘의 출처가 갈리면 검색엔진에 화면과 다른 답을 신고하게 된다(구조화 데이터 가이드라인 위반).
 * 분류 값은 auth.api FaqCategory 와 같아야 한다(gateway Wiki Glossary §6-5).
 */
export const FAQ_CATEGORY_LABEL = {
  DELIVERY: "배송",
  RETURN_EXCHANGE: "교환/반품",
  MEMBER: "회원",
  ORDER_PAYMENT: "주문/결제",
} as const;

export type FaqCategory = keyof typeof FAQ_CATEGORY_LABEL;

export interface Faq {
  publicId: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

/** FAQPage 구조화 데이터. 답변 문구를 가공하지 않고 화면 문구 그대로 싣는다. */
export function buildFaqJsonLd(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}
