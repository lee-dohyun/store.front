"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Pagination, SegmentedControl } from "@posselect/ui";
import { NOTICE_CATEGORY_LABEL, type NoticeSummary } from "./data";

const ALL = "ALL";
const PAGE_SIZE = 10;

const CATEGORY_ORDER: NoticeSummary["category"][] = ["NOTICE", "EVENT", "MAINTENANCE"];

function parsePageParam(raw: string | null): number {
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * 공지사항 목록 클라이언트 컴포넌트.
 *
 * 공지 건수가 늘어나면서 카테고리 필터(전체/공지/이벤트/점검)와 제목 검색을 추가하고,
 * 새로고침·링크 공유 시에도 페이지 위치가 유지되도록 URL `?page=` 쿼리와 양방향 동기화한다.
 *
 * @author leedohyun
 * @since 2026-12-25
 * @see {@link https://github.com/lee-dohyun/store.front/issues/137}
 */
export default function NoticesList({ notices }: { notices: NoticeSummary[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlPage = parsePageParam(searchParams.get("page"));
  const [page, setPage] = useState(urlPage);
  const [syncedUrlPage, setSyncedUrlPage] = useState(urlPage);
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL);
  const [keyword, setKeyword] = useState("");

  if (urlPage !== syncedUrlPage) {
    setSyncedUrlPage(urlPage);
    setPage(urlPage);
  }

  const updatePageInUrl = (nextPage: number) => {
    setPage(nextPage);
    const params = new URLSearchParams(searchParams.toString());
    if (nextPage <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(nextPage));
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const normalizedQuery = keyword.trim().toLowerCase();
  const filteredNotices = notices.filter((notice) => {
    const matchesCategory = selectedCategory === ALL || notice.category === selectedCategory;
    if (!matchesCategory) return false;
    if (normalizedQuery.length === 0) return true;
    return notice.title.toLowerCase().includes(normalizedQuery);
  });

  const totalPages = Math.max(1, Math.ceil(filteredNotices.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredNotices.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCategoryChange = (nextCategory: string) => {
    setSelectedCategory(nextCategory);
    if (page !== 1 || searchParams.has("page")) {
      updatePageInUrl(1);
    }
  };

  const handleKeywordChange = (nextKeyword: string) => {
    setKeyword(nextKeyword);
    if (page !== 1 || searchParams.has("page")) {
      updatePageInUrl(1);
    }
  };

  const emptyMessage =
    notices.length === 0 ? "등록된 공지사항이 없습니다." : "검색 조건에 맞는 공지사항이 없습니다.";

  return (
    <main
      style={{
        minHeight: "60vh",
        background: "var(--color-bg)",
        color: "var(--color-text)",
      }}
    >
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px 96px" }}>
        <h1 style={{ marginBottom: 32 }}>공지사항</h1>

        <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 32 }}>
          <input
            type="search"
            className="filter-search-input"
            value={keyword}
            onChange={(e) => handleKeywordChange(e.target.value)}
            placeholder="제목으로 검색"
            aria-label="공지사항 검색"
          />
          <SegmentedControl
            name="notice-category"
            value={selectedCategory}
            onChange={handleCategoryChange}
            options={[
              { label: "전체", value: ALL },
              ...CATEGORY_ORDER.map((c) => ({ label: NOTICE_CATEGORY_LABEL[c], value: c as string })),
            ]}
          />
        </div>

        {filteredNotices.length === 0 ? (
          <p className="text-muted" style={{ fontSize: 14 }}>
            {emptyMessage}
          </p>
        ) : (
          <>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>
              {pageItems.map((notice) => (
                <li key={notice.publicId} style={{ borderBottom: "1px solid var(--color-divider)" }}>
                  <Link
                    href={`/notices/${notice.publicId}`}
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: 12,
                      padding: "16px 4px",
                      color: "inherit",
                      textDecoration: "none",
                    }}
                  >
                    <span
                      className="tag"
                      style={{ flexShrink: 0, fontSize: 11 }}
                    >
                      {NOTICE_CATEGORY_LABEL[notice.category]}
                    </span>
                    <span style={{ flex: 1, minWidth: 0, fontSize: 14 }}>{notice.title}</span>
                    <span className="text-muted" style={{ flexShrink: 0, fontSize: 12 }}>
                      {notice.postedOn}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            {totalPages > 1 && (
              <div style={{ marginTop: 32 }}>
                <Pagination page={safePage} totalPages={totalPages} onPageChange={updatePageInUrl} />
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
