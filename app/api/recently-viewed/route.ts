import { NextResponse, type NextRequest } from "next/server";
import {
  RECENTLY_VIEWED_COOKIE_NAME,
  getRecentlyViewedProducts,
  parseRecentlyViewedIds,
} from "@/lib/recently-viewed";

/** 사용자별 `posselect_rv` 쿠키에 의존하므로 정적/공유 캐시에서 제외한다. */
export const dynamic = "force-dynamic";

const PRIVATE_NO_STORE_HEADERS = { "Cache-Control": "private, no-store" };

/**
 * 「최근 본 상품」 조회 GET API.
 *
 * 메인 페이지(`/`)에서 요청별 `cookies()` 호출을 분리해 ISR 캐시가 동작하도록 하기 위해
 * 쿠키 기반 상품 조회를 경량 GET 엔드포인트로 옮겼다.
 * `store-front-block-write` 게이트웨이 정책에 맞춰 GET 만 노출하며, 쿠키가 비어 있으면
 * `product-api` 호출 없이 즉시 빈 배열을 돌려준다.
 *
 * @author leedohyun
 * @since 2026-12-22
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 */
export async function GET(request: NextRequest) {
  const raw = request.cookies.get(RECENTLY_VIEWED_COOKIE_NAME)?.value;
  const ids = parseRecentlyViewedIds(raw);
  if (ids.length === 0) {
    return NextResponse.json([], { headers: PRIVATE_NO_STORE_HEADERS });
  }

  const products = await getRecentlyViewedProducts(ids);
  return NextResponse.json(products, { headers: PRIVATE_NO_STORE_HEADERS });
}
