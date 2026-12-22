import { BlueprintCorners } from "@posselect/ui";
import Image from "next/image";
import Link from "next/link";
import { WishlistButton } from "@/components/Wishlist";

export interface ProductCardItem {
  id: number;
  name: string;
  price: number;
  stockQuantity: number;
  thumbnailUrl: string | null;
}

/**
 * 메인 페이지 공용 상품 카드 그리드.
 *
 * 서버에서 ISR 로 렌더되는 베스트/신상품/카테고리 영역과 클라이언트에서 쿠키 기반으로 불러오는
 * 「최근 본 상품」 영역이 동일한 카드 마크업·찜 버튼을 유지하도록 추출했다.
 *
 * @author leedohyun
 * @since 2026-12-22
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 */
export default function ProductCardGrid({ products }: { products: ProductCardItem[] }) {
  if (products.length === 0) {
    return <div style={{ padding: "var(--space-4)", color: "var(--color-text-muted)" }}>상품이 없습니다.</div>;
  }

  return (
    <div className="product-grid">
      {products.map((p) => (
        // 하트는 링크의 형제로 둔다 — <a> 안에 <button> 을 넣으면 유효하지 않은 HTML 이고 클릭이 링크로 샌다.
        <div className="product-card-wrap" key={p.id}>
          <Link href={`https://product.posselect.com/products/${p.id}`} style={{ textDecoration: "none", color: "inherit" }}>
            <div className="card blueprint elev-sm" style={{ cursor: "pointer", height: "100%" }}>
              <BlueprintCorners />
              <div className="product-card-media" style={{ position: "relative", backgroundColor: "#f5f5f5" }}>
                {p.thumbnailUrl ? (
                  <Image src={p.thumbnailUrl} alt={p.name} fill style={{ objectFit: "cover" }} sizes="(max-width: 768px) 100vw, 33vw" />
                ) : (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#999" }}>이미지 없음</div>
                )}
              </div>
              <div className="product-card-body">
                {p.stockQuantity <= 0 && <div className="card-kicker" style={{ color: "var(--color-danger)" }}>품절</div>}
                <div className="card-title" style={{ fontSize: 14, marginTop: p.stockQuantity <= 0 ? "0.2rem" : "1.2rem" }}>
                  {p.name}
                </div>
                <div className="card-meta product-card-price">{p.price.toLocaleString()}원</div>
              </div>
            </div>
          </Link>
          <WishlistButton productId={p.id} productName={p.name} />
        </div>
      ))}
    </div>
  );
}
