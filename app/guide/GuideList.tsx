"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { UserGuide, UserGuideAudience } from "@/lib/guides";

type FilterTab = "all" | UserGuideAudience;

const TAB_OPTIONS: Array<{ key: FilterTab; label: string }> = [
  { key: "all", label: "전체" },
  { key: "customer", label: "고객 안내" },
  { key: "partner", label: "판매 파트너 안내" },
];

const AUDIENCE_LABEL: Record<UserGuideAudience, string> = {
  customer: "고객 안내",
  partner: "판매 파트너 안내",
};

const AUDIENCE_TAG_CLASS: Record<UserGuideAudience, string> = {
  customer: "tag tag-accent",
  partner: "tag tag-accent-2",
};

function getInitialTab(raw: string | null): FilterTab {
  if (raw === "customer" || raw === "partner") {
    return raw;
  }
  return "all";
}

function getVerificationBadge(lastVerified: string): { label: string; className: string } {
  const dateMatch = /\d{4}-\d{2}-\d{2}/.exec(lastVerified);
  if (lastVerified.startsWith("(미확인)") || lastVerified.startsWith("**(미확인)")) {
    return { label: "화면 확인 예정", className: "tag tag-warning" };
  }
  if (dateMatch) {
    return { label: `최종 확인 ${dateMatch[0]}`, className: "tag tag-success" };
  }
  return { label: "안내 문서", className: "tag tag-neutral" };
}

export default function GuideList({ guides }: Readonly<{ guides: UserGuide[] }>) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<FilterTab>(() =>
    getInitialTab(searchParams.get("audience"))
  );
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    let customer = 0;
    let partner = 0;
    for (const guide of guides) {
      if (guide.audience === "customer") customer += 1;
      else if (guide.audience === "partner") partner += 1;
    }
    return { all: guides.length, customer, partner };
  }, [guides]);

  const filteredGuides = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return guides.filter((guide) => {
      if (activeTab !== "all" && guide.audience !== activeTab) {
        return false;
      }
      if (normalized.length === 0) {
        return true;
      }
      const haystack = `${guide.title}\n${guide.summary}\n${guide.target}\n${guide.bodyMarkdown}`.toLowerCase();
      return haystack.includes(normalized);
    });
  }, [guides, activeTab, query]);

  return (
    <div>
      <div
        role="tablist"
        aria-label="대상별 설명서 분류"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "16px",
        }}
      >
        {TAB_OPTIONS.map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.key)}
              className={selected ? "btn btn-primary" : "btn btn-secondary"}
            >
              {tab.label} ({counts[tab.key]})
            </button>
          );
        })}
      </div>

      <div style={{ marginBottom: "24px" }}>
        <label
          htmlFor="guide-search"
          className="text-muted"
          style={{ display: "block", fontSize: "13px", marginBottom: "6px" }}
        >
          설명서 검색
        </label>
        <input
          id="guide-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="제목, 기능, 대상, 내용으로 검색해 보세요 (예: 주문, 장바구니, 상품 등록)"
          className="input"
        />
      </div>

      {filteredGuides.length === 0 ? (
        <div
          className="card"
          style={{
            padding: "32px 20px",
            textAlign: "center",
            color: "var(--color-neutral-700)",
          }}
        >
          조건에 맞는 사용 설명서가 없습니다. 다른 검색어나 탭을 선택해 주세요.
        </div>
      ) : (
        <ul
          style={{
            listStyle: "none",
            margin: 0,
            padding: 0,
            display: "grid",
            gap: "12px",
          }}
        >
          {filteredGuides.map((guide) => {
            const badge = getVerificationBadge(guide.lastVerified);
            return (
              <li key={guide.slug}>
                <Link
                  href={`/guide/${guide.slug}`}
                  className="card"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    padding: "18px 20px",
                    textDecoration: "none",
                    color: "var(--color-text)",
                    background: "var(--color-bg)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span className={AUDIENCE_TAG_CLASS[guide.audience]}>
                      {AUDIENCE_LABEL[guide.audience]}
                    </span>
                    <span className={badge.className}>{badge.label}</span>
                  </div>
                  <h2
                    style={{
                      fontSize: "20px",
                      margin: 0,
                      color: "var(--color-text)",
                      lineHeight: 1.3,
                      wordBreak: "keep-all",
                    }}
                  >
                    {guide.title}
                  </h2>
                  {guide.summary && (
                    <p
                      className="text-muted"
                      style={{
                        margin: 0,
                        fontSize: "14px",
                        lineHeight: 1.6,
                        wordBreak: "keep-all",
                      }}
                    >
                      {guide.summary}
                    </p>
                  )}
                  <div
                    className="text-muted"
                    style={{
                      fontSize: "12px",
                      marginTop: "2px",
                    }}
                  >
                    대상: {guide.target || "전체"}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
