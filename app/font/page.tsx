import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({ title: "PosSelect Sans 글꼴", path: "/font" });

const DOWNLOAD_PATH = "/downloads/PosSelectSans-0.310.zip";

const WEIGHTS = [
  { name: "Regular", weight: 400, use: "본문" },
  { name: "Bold", weight: 700, use: "제목" },
  { name: "Black", weight: 900, use: "배너와 강조 문구" },
];

/**
 * PosSelect Sans 글꼴 소개와 다운로드(store.front#140).
 *
 * 화면 글꼴은 @posselect/ui 가 제공하고, 여기서는 PC 설치용 ttf 묶음만 내려준다.
 * 바탕 글꼴의 조건에 따라 묶음에는 OFL.txt 가 반드시 들어 있어야 한다.
 *
 * @author leedohyun
 * @since 2026-12-27
 */
export default function FontPage() {
  return (
    <main style={{ minHeight: "60vh", background: "var(--color-bg)", color: "var(--color-text)" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px 96px" }}>
        <h1 style={{ marginBottom: 4 }}>PosSelect Sans</h1>
        <p className="text-muted" style={{ marginBottom: 24 }}>
          PosSelect 로고에서 출발한 글꼴입니다. 개인과 기업 모두 무료로 쓸 수 있습니다.
        </p>
        <a className="btn btn-primary" href={DOWNLOAD_PATH} download>
          글꼴 내려받기 (ZIP, 3.3MB)
        </a>

        <section style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: 20 }}>본문과 제목</h2>
          {WEIGHTS.map(({ name, weight, use }) => (
            <div key={name} style={{ borderTop: "1px solid var(--color-divider)", padding: "16px 0" }}>
              <p className="text-muted" style={{ fontSize: 13 }}>
                {name} · {use}
              </p>
              <p className="font-sample" style={{ fontWeight: weight }}>
                오늘 고른 상품이 내일 도착합니다 PosSelect 12,900원
              </p>
            </div>
          ))}
        </section>

        <section style={{ marginTop: 32 }}>
          <h2 style={{ fontSize: 20 }}>브랜드 문구</h2>
          <div style={{ borderTop: "1px solid var(--color-divider)", padding: "16px 0" }}>
            <p className="text-muted" style={{ fontSize: 13 }}>
              Black Italic · 로고 느낌의 짧은 문구
            </p>
            <p className="text-brand font-sample font-sample-brand" style={{ color: "var(--color-accent)" }}>
              당신을 위한 선택 PosSelect
            </p>
          </div>
        </section>

        <section style={{ marginTop: 32 }}>
          <h2 style={{ fontSize: 20 }}>사용 조건</h2>
          <ul style={{ paddingLeft: 20, listStyle: "disc" }}>
            <li>SIL Open Font License 1.1에 따라 무료로 쓰고, 수정하고, 다시 배포할 수 있습니다.</li>
            <li>다시 배포할 때는 함께 받은 OFL.txt를 넣어야 하며, 글꼴 파일만 따로 팔 수 없습니다.</li>
            <li>Regular·Bold·Black은 현대 한글 11,172자, Black Italic은 한글 2,350자를 지원합니다.</li>
            <li>Archivo와 Noto Sans KR을 바탕으로 만들었습니다.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
