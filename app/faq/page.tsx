import JsonLd from "@/components/JsonLd";
import { pageMetadata } from "@/lib/site";
import { getFaqs } from "./api";
import { buildFaqJsonLd } from "./data";
import FaqList from "./FaqList";

// 빌드 중에는 auth-api 에 닿지 않는다. 요청마다 서버에서 읽는다(store.front#53, gateway#417).
export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "자주 묻는 질문",
  description: "배송·교환/반품·회원 관련 자주 묻는 질문과 답변",
  path: "/faq",
});

// 구조화 데이터는 화면과 같은 목록에서 만든다(store.front#104). 필터와 무관하게 전체 질문을 싣는다 —
// 서버 HTML 의 첫 화면도 "전체"라 화면에 보이는 내용과 일치한다.
export default async function FAQPage() {
  const faqs = await getFaqs();
  return (
    <main
      style={{
        minHeight: "60vh",
        background: "var(--color-bg)",
        color: "var(--color-text)",
      }}
    >
      {faqs.length > 0 && <JsonLd data={buildFaqJsonLd(faqs)} />}
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px 96px" }}>
        <h1 style={{ marginBottom: 32 }}>자주 묻는 질문</h1>
        <FaqList faqs={faqs} />
      </div>
    </main>
  );
}
