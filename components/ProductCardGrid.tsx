import { ProductCard } from "@posselect/ui";
import { WishlistButton } from "@/components/Wishlist";

/**
 * 상품 카드 렌더링에 필요한 최소 요약 타입.
 *
 * `product.api` 의 `ProductSummaryResponse` / `ProductResponse` 가 이미 제공하는 노출 속성
 * (`listPrice`, `ratingAvg`, `reviewCount`, `shippingBadge`, `freeShipping`, `brand`)을 그대로 받아
 * 별도 파생 저장 없이 화면에서 할인율과 노출 여부를 계산한다.
 *
 * @author leedohyun
 * @since 2026-12-25
 * @see {@link https://github.com/lee-dohyun/store.front/issues/137}
 */
export interface ProductCardItem {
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
 * 정가와 판매가로 정수 할인율을 계산한다.
 *
 * 할인율이 0% 로 반올림되는 미세 차이나 정가가 판매가 이하인 경우에는 `undefined` 를 돌려줘
 * 무의미한 `0%` 배지와 취소선 가격이 노출되지 않게 한다.
 *
 * @author leedohyun
 * @since 2026-12-25
 * @see {@link https://github.com/lee-dohyun/store.front/issues/137}
 */
function computeDiscount(listPrice: number | null | undefined, price: number): {
  originalPrice?: number;
  discountRate?: number;
} {
  if (typeof listPrice !== "number" || listPrice <= price || listPrice <= 0 || price < 0) {
    return {};
  }
  const rate = Math.round(((listPrice - price) / listPrice) * 100);
  if (rate <= 0) return {};
  return { originalPrice: listPrice, discountRate: rate };
}

/**
 * 메인 페이지 공용 상품 카드 그리드.
 *
 * 서버에서 ISR 로 렌더되는 베스트/신상품/카테고리 영역과 클라이언트에서 쿠키 기반으로 불러오는
 * 「최근 본 상품」 영역이 `@posselect/ui` `<ProductCard>` 로 통일된 가격·평점·배송 배지를 쓰도록 한다.
 * `<WishlistButton>` 은 `<a>` 안에 `<button>` 을 중첩하지 않기 위해 형제 요소로 유지한다.
 *
 * @author leedohyun
 * @since 2026-12-25
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 * @see {@link https://github.com/lee-dohyun/store.front/issues/137}
 */
export default function ProductCardGrid({ products }: { products: ProductCardItem[] }) {
  if (products.length === 0) {
    return <div className="text-muted" style={{ padding: "var(--space-4)" }}>상품이 없습니다.</div>;
  }

  return (
    <div className="product-grid">
      {products.map((p) => {
        const { originalPrice, discountRate } = computeDiscount(p.listPrice, p.price);
        const hasReviews = typeof p.reviewCount === "number" && p.reviewCount > 0;
        const rating = hasReviews && typeof p.ratingAvg === "number" && Number.isFinite(p.ratingAvg)
          ? p.ratingAvg
          : undefined;
        const brand = typeof p.brand === "string" && p.brand.trim().length > 0 ? p.brand.trim() : null;

        return (
          // 하트는 링크(ProductCard)의 형제로 둔다 — <a> 안에 <button> 을 넣으면 유효하지 않은 HTML 이다.
          <div className="product-card-wrap" key={p.id}>
            <ProductCard
              id={p.id}
              name={p.name}
              price={p.price}
              thumbnailUrl={p.thumbnailUrl}
              originalPrice={originalPrice}
              discountRate={discountRate}
              shippingBadge={p.shippingBadge ?? undefined}
              isFreeShipping={Boolean(p.freeShipping)}
              rating={rating}
              reviewCount={hasReviews ? p.reviewCount! : undefined}
              isSoldOut={p.stockQuantity <= 0}
              href={`https://product.posselect.com/products/${p.id}`}
            />
            {brand && <div className="product-card-brand">{brand}</div>}
            <WishlistButton productId={p.id} productName={p.name} />
          </div>
        );
      })}
    </div>
  );
}
