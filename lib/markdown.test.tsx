import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { isSafeHref, MarkdownContent } from "./markdown";

describe("isSafeHref", () => {
  it("http, https, 단일 슬래시 상대 경로만 허용한다", () => {
    expect(isSafeHref("https://www.posselect.com/guide")).toBe(true);
    expect(isSafeHref("http://example.com")).toBe(true);
    expect(isSafeHref("/guide/browse-main-page")).toBe(true);
    expect(isSafeHref("//evil.example.com")).toBe(false);
    expect(isSafeHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHref("data:text/html,<script>alert(1)</script>")).toBe(false);
  });
});

describe("MarkdownContent", () => {
  it("제목·표·목록·코드블록·강조·안전한 링크를 렌더링한다", () => {
    const md = `## 안내 제목
### 하위 제목
일반 **강조** 문장과 \`inline-code\` 그리고 [공식 링크](https://www.posselect.com) 와 <https://partner.posselect.com>.

| 항목 | 값 |
|---|---|
| 상태 | 완료 |

- 불릿 하나
- 불릿 둘

1. 첫째
2. 둘째

\`\`\`txt
code block content
\`\`\`
`;
    const { container } = render(<MarkdownContent markdown={md} />);

    expect(screen.getByRole("heading", { level: 2, name: "안내 제목" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "하위 제목" })).toBeInTheDocument();
    expect(screen.getByText("강조").tagName).toBe("STRONG");
    expect(screen.getByText("inline-code").tagName).toBe("CODE");
    expect(screen.getByRole("link", { name: "공식 링크" })).toHaveAttribute(
      "href",
      "https://www.posselect.com"
    );
    expect(screen.getByRole("link", { name: "https://partner.posselect.com" })).toHaveAttribute(
      "rel",
      "noopener noreferrer"
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(container.querySelector(".table-wrap")).not.toBeNull();
    expect(screen.getByText("불릿 하나").tagName).toBe("LI");
    expect(screen.getByText("첫째").tagName).toBe("LI");
    expect(screen.getByText("code block content").tagName).toBe("CODE");
  });

  it("javascript: 링크와 원시 HTML 은 실행 가능한 요소로 렌더링하지 않는다", () => {
    const md = `[위험 링크](javascript:alert(1)) <script>alert(1)</script>`;
    const { container } = render(<MarkdownContent markdown={md} />);

    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
    expect(screen.getByText(/위험 링크/)).toBeInTheDocument();
  });
});
