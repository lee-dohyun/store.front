import { fetchProductApiOrNull } from "./product-api";
import type { RecentlyViewedProduct } from "./recently-viewed-cookie";

/**
 * 「최근 본 상품」 rail 의 데이터(store.front#37, #122).
 *
 * 최근 본 상품의 원본은 posselect-shell 이 product.posselect.com 의 localStorage 에 쌓는 기록이다.
 * localStorage 는 origin 단위라 이 호스트(www/home)에서는 읽을 수 없어서, 셸이 상품 ID 만
 * `.posselect.com` 쿠키(`posselect_rv`)로 미러한다(posselect-shell#160).
 * 메인 페이지 자체는 ISR 로 캐시하고, 이 모듈은 GET `/api/recently-viewed` 에서 쿠키가 있는 방문자에
 * 한해 product-api 에서 최신 상품 정보를 조회한다 — 쿠키에 이름·가격을 넣지 않았으므로 가격은 항상 현재 값이다.
 *
 * @author leedohyun
 * @since 2026-12-18
 * @see {@link https://github.com/lee-dohyun/store.front/issues/37}
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 */
export {
  RECENTLY_VIEWED_COOKIE_NAME,
  RECENTLY_VIEWED_RAIL_LIMIT,
  parseRecentlyViewedIds,
  readRecentlyViewedCookie,
  type RecentlyViewedProduct,
} from "./recently-viewed-cookie";

interface ProductDetail {
  id: number;
  name: string;
  price: number;
  stockQuantity: number;
  images?: { imageUrl: string }[];
  listPrice?: number | null;
  ratingAvg?: number | null;
  reviewCount?: number | null;
  shippingBadge?: string | null;
  freeShipping?: boolean;
  brand?: string | null;
}

/**
 * 쿠키 순서(최근순)를 유지해 상품을 돌려준다.
 *
 * 404(삭제·비공개 전환된 상품)는 조용히 뺀다. 그 밖의 실패도 이 rail 에서는 해당 상품만 빼고 로그를 남긴다 —
 * 쿠키는 30일 동안 남으므로, 상품 하나의 오류가 그 사용자에게만 에러로 번지지 않게 하기 위해서다.
 * product-api 자체가 죽은 경우는 메인 페이지의 베스트/신상품 조회가 예외를 던져 그대로 드러난다(#41).
 *
 * @author leedohyun
 * @since 2026-12-18
 * @see {@link https://github.com/lee-dohyun/store.front/issues/37}
 * @see {@link https://github.com/lee-dohyun/store.front/issues/137}
 */
export async function getRecentlyViewedProducts(ids: number[]): Promise<RecentlyViewedProduct[]> {
  const results = await Promise.all(
    ids.map(async (id): Promise<RecentlyViewedProduct | null> => {
      try {
        const p: ProductDetail | null = await fetchProductApiOrNull(`/api/products/${id}`, { next: { revalidate: 300 } });
        if (!p) return null;
        return {
          id: p.id,
          name: p.name,
          price: p.price,
          stockQuantity: p.stockQuantity,
          thumbnailUrl: p.images?.[0]?.imageUrl ?? null,
          listPrice: p.listPrice ?? null,
          ratingAvg: p.ratingAvg ?? null,
          reviewCount: p.reviewCount ?? null,
          shippingBadge: p.shippingBadge ?? null,
          freeShipping: p.freeShipping ?? false,
          brand: p.brand ?? null,
        };
      } catch (e) {
        console.error("[Home/recentlyViewed] 상품 조회 실패 - 속성: { id:", id, ", error:", e, "}");
        return null;
      }
    }),
  );
  return results.filter((p): p is RecentlyViewedProduct => p !== null);
}
