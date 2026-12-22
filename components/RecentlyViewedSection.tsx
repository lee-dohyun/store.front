"use client";

import { useEffect, useState } from "react";
import ProductCardGrid from "@/components/ProductCardGrid";
import {
  parseRecentlyViewedIds,
  readRecentlyViewedCookie,
  type RecentlyViewedProduct,
} from "@/lib/recently-viewed-cookie";

/**
 * 「최근 본 상품」 클라이언트 섹션(store.front#37, #122).
 *
 * 메인 페이지 HTML 을 사용자 쿠키와 무관하게 ISR 로 캐시하기 위해 쿠키 판별과 조회를
 * 클라이언트로 분리했다. `posselect_rv` 쿠키에 유효한 숫자 ID 가 있을 때만 `/api/recently-viewed`
 * GET 요청을 보내므로, 첫 방문자·크롤러·부하 테스트 요청에는 추가 네트워크 호출이 발생하지 않는다.
 *
 * @author leedohyun
 * @since 2026-12-22
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 */
export default function RecentlyViewedSection() {
  const [products, setProducts] = useState<RecentlyViewedProduct[]>([]);

  useEffect(() => {
    const ids = parseRecentlyViewedIds(readRecentlyViewedCookie(document.cookie));
    if (ids.length === 0) return;

    const controller = new AbortController();
    fetch("/api/recently-viewed", {
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: RecentlyViewedProduct[] | null) => {
        if (!Array.isArray(data) || data.length === 0) return;
        setProducts(data);
      })
      .catch(() => {
        // 부가 기능이다 — 조회 실패나 언마운트 취소 시 영역을 숨기고 메인 본문은 그대로 유지한다.
      });

    return () => {
      controller.abort();
    };
  }, []);

  if (products.length === 0) return null;

  return (
    <section id="recently-viewed" style={{ marginBottom: "var(--space-8)" }}>
      <h2 style={{ fontSize: 20, fontWeight: "bold", marginBottom: "var(--space-4)" }}>최근 본 상품</h2>
      <ProductCardGrid products={products} />
    </section>
  );
}
