import { fetchProductApiOrNull } from "./product-api";

/**
 * 「최근 본 상품」 rail 의 데이터(store.front#37).
 *
 * 최근 본 상품의 원본은 posselect-shell 이 product.posselect.com 의 localStorage 에 쌓는 기록이다.
 * localStorage 는 origin 단위라 이 호스트(www/home)에서는 읽을 수 없어서, 셸이 상품 ID 만
 * `.posselect.com` 쿠키(아래 이름)로 미러한다(posselect-shell#160). 이 모듈은 그 쿠키를 서버에서 읽고
 * 상품 정보는 product-api 에서 새로 조회한다 — 쿠키에 이름·가격을 넣지 않았으므로 가격은 항상 현재 값이다.
 *
 * 쿠키 값은 브라우저가 보낸 것이라 믿지 않는다: 숫자 ID 만 통과시키고 개수를 제한한다.
 */
export const RECENTLY_VIEWED_COOKIE_NAME = "posselect_rv";
export const RECENTLY_VIEWED_RAIL_LIMIT = 10;

export interface RecentlyViewedProduct {
  id: number;
  name: string;
  price: number;
  stockQuantity: number;
  thumbnailUrl: string | null;
}

interface ProductDetail {
  id: number;
  name: string;
  price: number;
  stockQuantity: number;
  images?: { imageUrl: string }[];
}

export function parseRecentlyViewedIds(raw: string | undefined, limit = RECENTLY_VIEWED_RAIL_LIMIT): number[] {
  if (!raw) return [];
  const ids: number[] = [];
  for (const part of raw.split(".")) {
    if (!/^\d{1,15}$/.test(part)) continue;
    const id = Number(part);
    if (id <= 0 || ids.includes(id)) continue;
    ids.push(id);
    if (ids.length >= limit) break;
  }
  return ids;
}

/**
 * 쿠키 순서(최근순)를 유지해 상품을 돌려준다.
 *
 * 404(삭제·비공개 전환된 상품)는 조용히 뺀다. 그 밖의 실패도 이 rail 에서는 해당 상품만 빼고 로그를 남긴다 —
 * 쿠키는 30일 동안 남으므로, 상품 하나의 오류가 그 사용자에게만 메인 전체를 500 으로 만드는 일을 막기 위해서다.
 * product-api 자체가 죽은 경우는 같은 페이지의 베스트/신상품 조회가 예외를 던져 그대로 드러난다(#41).
 */
export async function getRecentlyViewedProducts(ids: number[]): Promise<RecentlyViewedProduct[]> {
  const results = await Promise.all(
    ids.map(async (id) => {
      try {
        const p: ProductDetail | null = await fetchProductApiOrNull(`/api/products/${id}`, { next: { revalidate: 300 } });
        if (!p) return null;
        return {
          id: p.id,
          name: p.name,
          price: p.price,
          stockQuantity: p.stockQuantity,
          thumbnailUrl: p.images?.[0]?.imageUrl ?? null,
        };
      } catch (e) {
        console.error("[Home/recentlyViewed] 상품 조회 실패 - 속성: { id:", id, ", error:", e, "}");
        return null;
      }
    }),
  );
  return results.filter((p): p is RecentlyViewedProduct => p !== null);
}
