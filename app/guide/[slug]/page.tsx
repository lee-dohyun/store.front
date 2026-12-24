import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicGuideBySlug } from "@/lib/guides";
import { isSafeHref, MarkdownContent } from "@/lib/markdown";
import { pageMetadata } from "@/lib/site";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getPublicGuideBySlug(slug);
  if (!guide) {
    return pageMetadata({
      title: "사용 설명서를 찾을 수 없습니다",
      description: "요청하신 PosSelect 사용 설명서를 찾을 수 없습니다.",
      path: `/guide/${slug}`,
    });
  }
  return pageMetadata({
    title: guide.title,
    description: guide.summary || `${guide.title} — PosSelect 사용 설명서`,
    path: `/guide/${guide.slug}`,
  });
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = await getPublicGuideBySlug(slug);
  if (!guide) {
    notFound();
  }

  const audienceLabel = guide.audience === "partner" ? "판매 파트너 안내" : "고객 안내";
  const audienceTagClass = guide.audience === "partner" ? "tag tag-accent-2" : "tag tag-accent";

  const metaRows: Array<{ label: string; value: string; isLink?: boolean }> = [
    { label: "대상", value: guide.target },
    { label: "화면 주소", value: guide.screenUrl, isLink: true },
    { label: "필요한 권한", value: guide.permission },
    { label: "최종 확인", value: guide.lastVerified },
    { label: "관련 이슈", value: guide.relatedIssue },
  ].filter((row) => row.value.trim().length > 0);

  return (
    <main
      style={{
        minHeight: "60vh",
        background: "var(--color-bg)",
        color: "var(--color-text)",
      }}
    >
      <article className="container" style={{ maxWidth: 840, paddingBlock: "36px 80px" }}>
        <div style={{ marginBottom: "20px" }}>
          <Link
            href={guide.audience === "partner" ? "/guide?audience=partner" : "/guide"}
            style={{ fontSize: "14px", textDecoration: "none", color: "var(--color-accent)" }}
          >
            ← 사용 설명서 목록
          </Link>
        </div>

        <header style={{ marginBottom: "24px" }}>
          <div style={{ marginBottom: "10px" }}>
            <span className={audienceTagClass}>{audienceLabel}</span>
          </div>
          <h1 style={{ fontSize: "30px", lineHeight: 1.25, wordBreak: "keep-all", margin: 0 }}>
            {guide.title}
          </h1>
        </header>

        {metaRows.length > 0 && (
          <section
            aria-label="설명서 기본 정보"
            className="card"
            style={{
              padding: "16px 18px",
              marginBottom: "28px",
              background: "var(--color-surface)",
            }}
          >
            <dl style={{ margin: 0, display: "grid", gap: "10px" }}>
              {metaRows.map((row) => (
                <div
                  key={row.label}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "92px 1fr",
                    gap: "12px",
                    fontSize: "14px",
                    lineHeight: 1.55,
                  }}
                >
                  <dt
                    style={{
                      fontWeight: 600,
                      color: "var(--color-neutral-700)",
                    }}
                  >
                    {row.label}
                  </dt>
                  <dd style={{ margin: 0, wordBreak: "break-word" }}>
                    {row.isLink && isSafeHref(row.value) ? (
                      <a
                        href={row.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "var(--color-accent)", textDecoration: "underline" }}
                      >
                        {row.value}
                      </a>
                    ) : (
                      row.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <MarkdownContent markdown={guide.bodyMarkdown} />

        <div
          style={{
            marginTop: "40px",
            paddingTop: "20px",
            borderTop: "1px solid var(--color-divider)",
          }}
        >
          <Link href="/guide" className="btn btn-secondary">
            ← 전체 사용 설명서로 돌아가기
          </Link>
        </div>
      </article>
    </main>
  );
}
