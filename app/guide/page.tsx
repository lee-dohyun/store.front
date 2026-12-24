import { Suspense } from "react";
import { getPublicGuides } from "@/lib/guides";
import { pageMetadata } from "@/lib/site";
import GuideList from "./GuideList";

export const revalidate = 300;

export const metadata = pageMetadata({
  title: "사용 설명서",
  description: "PosSelect 고객·판매 파트너 사용 설명서",
  path: "/guide",
});

export default async function GuidePage() {
  const guides = await getPublicGuides();

  return (
    <main
      style={{
        minHeight: "60vh",
        background: "var(--color-bg)",
        color: "var(--color-text)",
      }}
    >
      <div className="container" style={{ maxWidth: 920, paddingBlock: "40px 80px" }}>
        <header style={{ marginBottom: "28px" }}>
          <h1 style={{ marginBottom: "10px" }}>사용 설명서</h1>
          <p className="text-muted" style={{ margin: 0, fontSize: "15px", wordBreak: "keep-all" }}>
            PosSelect 쇼핑몰 이용 방법과 판매 파트너 상품 등록 절차를 한곳에서 찾아볼 수 있습니다.
          </p>
        </header>
        <Suspense
          fallback={
            <p className="text-muted" style={{ fontSize: "14px" }}>
              설명서 목록을 불러오는 중입니다...
            </p>
          }
        >
          <GuideList guides={guides} />
        </Suspense>
      </div>
    </main>
  );
}
