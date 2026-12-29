/**
 * 「최근 본 상품」 쿠키 파싱 유틸리티(클라이언트·서버 공용).
 *
 * 메인 페이지에서 요청별 `cookies()` 의존성을 제거해 ISR 캐시를 적용하기 위해(store.front#122),
 * 서버 전용 `product-api` 호출과 분리된 순수 파싱 함수만 별도 모듈로 두어 클라이언트 번들에
 * 클러스터 내부 API 주소가 유입되지 않게 한다.
 *
 * @author leedohyun
 * @since 2026-12-22
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 */
export const RECENTLY_VIEWED_COOKIE_NAME = "posselect_rv";
export const RECENTLY_VIEWED_RAIL_LIMIT = 10;

export interface RecentlyViewedProduct {
  id: number;
  name: string;
  price: number;
  stockQuantity: number;
  thumbnailUrl: string | null;
  listPrice?: number | null;
  ratingAvg?: number | null;
  reviewCount?: number | null;
  shippingBadge?: string | null;
  freeShipping?: boolean;
  brand?: string | null;
}

/**
 * `document.cookie` 또는 HTTP `Cookie` 헤더 문자열에서 `posselect_rv` 값을 추출한다.
 *
 * 쿠키 이름이 같은 접두어를 가진 다른 키(`posselect_rv_extra` 등)와 혼동되지 않도록
 * `name=` 전체 접두어로 비교하고, 잘못 인코딩된 값이 들어와도 예외 없이 원문을 반환해
 * 이후 ID 검증 단계에서 안전하게 걸러지도록 한다.
 *
 * @author leedohyun
 * @since 2026-12-22
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 */
export function readRecentlyViewedCookie(cookieHeader: string | undefined): string | undefined {
  if (!cookieHeader) return undefined;
  const prefix = `${RECENTLY_VIEWED_COOKIE_NAME}=`;
  for (const segment of cookieHeader.split(";")) {
    const trimmed = segment.trim();
    if (!trimmed.startsWith(prefix)) continue;
    const rawValue = trimmed.slice(prefix.length);
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return undefined;
}

/**
 * 쿠키 문자열에서 양의 정수 상품 ID 목록을 최근순(원본 순서)으로 추출한다.
 *
 * 브라우저가 보낸 쿠키 값은 신뢰하지 않고 숫자 형식·중복·개수 상한을 엄격히 검증한다.
 *
 * @author leedohyun
 * @since 2026-12-18
 * @see {@link https://github.com/lee-dohyun/store.front/issues/37}
 */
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
