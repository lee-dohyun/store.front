import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/site";
import { getNotice } from "../api";
import { NOTICE_CATEGORY_LABEL } from "../data";

// 빌드 중에는 auth-api 에 닿지 않는다. 요청마다 서버에서 읽는다(store.front#53, gateway#417).
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

// 서버 컴포넌트로 바꿔 공지 제목을 <title>·canonical 로 낸다(store.front#103). 본문은 원래도 서버 HTML 에 있었다.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const notice = await getNotice(id);
  // 없는 공지는 canonical 없이 404 로 보낸다 — 없는 주소를 대표 주소로 신고하지 않기 위해서다.
  if (!notice) notFound();
  return pageMetadata({
    title: notice.title,
    description: notice.body.split("\n")[0].slice(0, 120),
    path: `/notices/${notice.publicId}`,
  });
}

export default async function NoticeDetailPage({ params }: Props) {
  const { id } = await params;
  const notice = await getNotice(id);

  // 없는 공지는 404 로 응답한다(store.front#117). 예전엔 안내 화면을 200 으로 내보내 검색엔진이
  // 없는 주소를 정상 페이지로 색인할 수 있었다(soft 404). 화면은 공용 app/not-found.tsx 가 받는다.
  // API 가 404 일 때만 여기로 온다. 5xx·네트워크 오류는 getNotice 가 던져 500 이 된다 —
  // 일시 장애가 404 로 둔갑하면 색인에서 지워진다.
  if (!notice) notFound();

  return (
    <main
      style={{
        minHeight: "60vh",
        background: "var(--color-bg)",
        color: "var(--color-text)",
      }}
    >
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px 96px" }}>
        <span className="tag" style={{ fontSize: 11, marginBottom: 12, display: "inline-flex" }}>
          {NOTICE_CATEGORY_LABEL[notice.category]}
        </span>
        <h1 style={{ marginBottom: 8 }}>{notice.title}</h1>
        <p className="text-muted" style={{ fontSize: 13, marginBottom: 32 }}>
          {notice.postedOn}
        </p>

        <p style={{ whiteSpace: "pre-line", fontSize: 14, opacity: 0.88, lineHeight: 1.7 }}>
          {notice.body}
        </p>

        <hr className="hr" style={{ margin: "40px 0" }} />

        <Link href="/notices">목록으로 돌아가기</Link>
      </div>
    </main>
  );
}
