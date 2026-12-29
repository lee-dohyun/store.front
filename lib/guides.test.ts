import { describe, expect, it } from "vitest";
import { GUIDE_SOURCES, makeGuideSlug, parseGuideMarkdown } from "./guides";

const SAMPLE_MD = `# 테스트 기능 사용 설명서

| 항목 | 내용 |
|---|---|
| 대상 | 고객(로그인 여부 무관) |
| 화면 주소 | <https://www.posselect.com/sample> |
| 필요한 권한 | 없음 |
| 최종 확인 | 2026-12-24 운영 화면에서 확인 |
| 관련 이슈 | lee-dohyun/store.front#99 |

## 1. 이 기능으로 할 수 있는 일
첫 번째 요약 문장입니다.
두 번째 요약 문장입니다.

## 2. 시작하기 전에
- 준비 사항 없음

## 3. 따라 하기
1. 버튼을 누른다.

## 7. 알아 둘 제한 사항
- 제한 사항 예시
`;

describe("makeGuideSlug", () => {
  it("partner.front 설명서는 partner- 접두사를 붙인다", () => {
    expect(makeGuideSlug("partner.front", "product-registration.md")).toBe(
      "partner-product-registration"
    );
  });

  it("고객용 저장소 설명서는 파일명 확장자만 제거한다", () => {
    expect(makeGuideSlug("store.front", "browse-main-page.md")).toBe("browse-main-page");
    expect(makeGuideSlug("customer.front", "order-history.md")).toBe("order-history");
  });
});

describe("GUIDE_SOURCES", () => {
  it("공개 저장소 5곳만 포함하고 admin.front 는 절대 포함하지 않는다", () => {
    const repos = GUIDE_SOURCES.map((source) => source.repo);
    expect(repos).toEqual([
      "store.front",
      "customer.front",
      "product.front",
      "posselect-shell",
      "partner.front",
    ]);
    expect(repos).not.toContain("admin.front");
  });
});

describe("parseGuideMarkdown", () => {
  it("제목·메타데이터·요약을 추출하고 본문에서 메타데이터 표를 분리한다", () => {
    const parsed = parseGuideMarkdown(
      {
        slug: "sample",
        repo: "store.front",
        fileName: "sample.md",
        audience: "customer",
      },
      SAMPLE_MD
    );

    expect(parsed.title).toBe("테스트 기능 사용 설명서");
    expect(parsed.target).toBe("고객(로그인 여부 무관)");
    expect(parsed.screenUrl).toBe("https://www.posselect.com/sample");
    expect(parsed.permission).toBe("없음");
    expect(parsed.lastVerified).toBe("2026-12-24 운영 화면에서 확인");
    expect(parsed.relatedIssue).toBe("lee-dohyun/store.front#99");
    expect(parsed.summary).toBe("첫 번째 요약 문장입니다. 두 번째 요약 문장입니다.");
    expect(parsed.bodyMarkdown.startsWith("## 1. 이 기능으로 할 수 있는 일")).toBe(true);
    expect(parsed.bodyMarkdown).not.toContain("| 대상 |");
  });
});
