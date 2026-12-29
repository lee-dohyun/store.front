import { Suspense } from "react";
import { pageMetadata } from "@/lib/site";
import { getNotices } from "./api";
import NoticesList from "./NoticesList";

// 빌드 중에는 auth-api 에 닿지 않는다. 요청마다 서버에서 읽는다(store.front#53, gateway#417).
export const dynamic = "force-dynamic";

// 목록 페이지네이션이 client 상태라 화면은 NoticesList 에 두고, 메타데이터만 서버에서 낸다(store.front#103).
export const metadata = pageMetadata({
  title: "공지사항",
  description: "PosSelect 공지사항 — 배송·점검·약관 변경 안내",
  path: "/notices",
});

export default async function NoticesPage() {
  const notices = await getNotices();
  return (
    <Suspense
      fallback={
        <main style={{ minHeight: "60vh", background: "var(--color-bg)", color: "var(--color-text)" }}>
          <div style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px 96px" }}>
            <h1 style={{ marginBottom: 32 }}>공지사항</h1>
            <p className="text-muted" style={{ fontSize: 14 }}>공지사항을 불러오는 중입니다...</p>
          </div>
        </main>
      }
    >
      <NoticesList notices={notices} />
    </Suspense>
  );
}
