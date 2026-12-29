import { BlueprintCorners, CategoryTiles } from "@posselect/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import BannerCarousel from "@/components/BannerCarousel";
import CategoryIcon from "@/components/CategoryIcon";
import HomeQuickMenu from "@/components/HomeQuickMenu";
import ProductCardGrid from "@/components/ProductCardGrid";
import RecentlyViewedSection from "@/components/RecentlyViewedSection";
import { WishlistProvider } from "@/components/Wishlist";
import { topLevelCategoryLinks, type Category } from "@/lib/main-categories";
import { fetchProductApi } from "@/lib/product-api";
import { pageMetadata } from "@/lib/site";

/**
 * 런타임 전용 ISR 메인 페이지 세그먼트(store.front#122).
 *
 * 정적 `app/page.tsx` 에서 `force-dynamic` 을 빼면 GitHub 호스티드 러너가 빌드 타임에
 * 클러스터 내부 주소(`product-api.customer.svc.cluster.local`)를 호출해 빌드가 깨지거나(#53)
 * 빈 쇼핑몰 HTML 을 이미지에 굽는다(#41). 반대로 `force-dynamic` + `cookies()` 를 유지하면
 * 모든 방문자마다 전체 HTML 을 매번 SSR 렌더링해 80 VUs 에서 CPU 가 포화된다(gateway#336).
 *
 * 해결: `next.config.ts` 가 `/` 를 `/home/main` 으로 내부 rewrite 하고, 이 동적 세그먼트는
 * `generateStaticParams() => []` 로 빌드 타임 프리렌더를 0건으로 건너뛴 뒤 런타임 첫 요청부터
 * `revalidate = 60` ISR 캐시로 HTML 을 재사용한다. 개인화 영역(최근 본 상품·찜)은
 * 클라이언트 컴포넌트(`RecentlyViewedSection`, `WishlistProvider`)가 마운트 후 처리한다.
 *
 * @author leedohyun
 * @since 2026-12-22
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 * @see {@link https://github.com/lee-dohyun/store.front/issues/41}
 * @see {@link https://github.com/lee-dohyun/store.front/issues/53}
 */
export const revalidate = 60;
export const dynamicParams = true;

export function generateStaticParams(): Array<{ slot: string }> {
  return [];
}

// 제목은 layout 기본값("PosSelect") 그대로, canonical·og:url 만 대표 호스트 루트로 낸다(store.front#103).
export const metadata = pageMetadata({ path: "/" });

interface ProductSummary {
  id: number;
  categoryId: number;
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

interface Banner {
  id: number;
  title: string;
  subtitle: string;
  imageUrl: string | null;
  link: string;
  bgColor: string;
}

interface AdCampaign {
  id: number;
  title: string;
  subtitle: string;
  link: string;
  bgColor: string;
  sponsorName: string;
}

// 실제 동작과 같은 문구만 둔다(store.front#136). 앞의 둘은 배송·환불 안내(/shipping)와 order.api ClaimCommitter 규칙이다.
// 결제 인증(gateway#319)과 "검수한 상품만 판매"는 사실이 아니라 뺐다 — 자사 상품은 검수를 거치지 않는다.
const TRUST_POINTS = [
  "출고 전 취소는 즉시 환불",
  "배송 완료 후 7일 이내 반품 신청",
  "고객센터 평일 09:00~18:00 운영",
];

async function getBestProducts(): Promise<ProductSummary[]> {
  return await fetchProductApi("/api/products/main/best?limit=10", { next: { revalidate: 300 } });
}

async function getNewProducts(): Promise<ProductSummary[]> {
  return await fetchProductApi("/api/products/main/new?limit=10", { next: { revalidate: 300 } });
}

async function getProductsByCategory(): Promise<Record<string, ProductSummary[]>> {
  return await fetchProductApi("/api/products/main/by-category", { next: { revalidate: 600 } });
}

async function getCategories(): Promise<Category[]> {
  return await fetchProductApi("/api/categories", { next: { revalidate: 300 } });
}

/**
 * product.api에서 메인 페이지 상단 프로모션 배너 목록을 조회합니다.
 *
 * 배너는 부가 영역이므로 조회 실패 시 메인 전체를 500으로 만들지 않고 빈 목록으로 폴백한다.
 *
 * @author leedohyun
 * @since 2026-12-22
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 */
async function getBanners(): Promise<Banner[]> {
  try {
    return await fetchProductApi("/api/products/main/banners", { next: { revalidate: 300 } });
  } catch (e) {
    console.error("[Home/getBanners] 배너 조회 실패 - 속성: { error: ", e, " }");
    return [];
  }
}

/**
 * 임시 광고 목업 함수 (백엔드 연동 전까지)
 *
 * @author leedohyun
 * @since 2026-12-22
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 */
async function getAdCampaign(): Promise<AdCampaign | null> {
  // 실제 API 연동 시 fetchAdApi('/api/ads/main') 형태로 교체 예정
  return {
    id: 999,
    title: "PosSelect 파트너사 모집",
    subtitle: "입점을 원하는 판매자의 문의를 받고 있습니다.",
    link: "/partners",
    bgColor: "#2a2a2a",
    sponsorName: "PosSelect Partners",
  };
}

/**
 * 쇼핑몰 메인 페이지 서버 컴포넌트.
 *
 * 허용된 슬롯(`main`)만 렌더하고 그 외 경로는 404 로 차단해 임의 URL 에 대한 불필요한
 * ISR 캐시 엔트리 생성을 막는다.
 *
 * @author leedohyun
 * @since 2026-12-22
 * @see {@link https://github.com/lee-dohyun/store.front/issues/122}
 */
export default async function HomePage({ params }: { params: Promise<{ slot: string }> }) {
  const { slot } = await params;
  if (slot !== "main") {
    notFound();
  }

  const [bestProducts, newProducts, productsByCategory, categories, banners, adCampaign] = await Promise.all([
    getBestProducts(),
    getNewProducts(),
    getProductsByCategory(),
    getCategories(),
    getBanners(),
    getAdCampaign(),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const categoryTiles = topLevelCategoryLinks(categories).map((c) => ({ ...c, icon: <CategoryIcon name={c.label} /> }));

  return (
    <main style={{ minHeight: "100vh", background: "var(--color-bg)", color: "var(--color-text)" }}>
      <h1 className="sr-only">PosSelect 쇼핑몰</h1>
      {/* 신뢰 안내 바 */}
      <div className="trust-bar">
        {/* 좁은 화면에서 가로로 스크롤되므로 키보드로도 닿아야 한다(gateway#421). */}
        <div className="container trust-bar-items" role="region" aria-label="쇼핑 안내" tabIndex={0}>
          {TRUST_POINTS.map((t) => (
            <span key={t} className="trust-bar-item">
              ✓ {t}
            </span>
          ))}
        </div>
      </div>

      {/* 배너 영역 */}
      {banners.length > 0 && (
        <div className="container" style={{ marginBlock: "var(--space-6)" }}>
          <BannerCarousel initialBanners={banners} />
        </div>
      )}

      {/* 대분류 카테고리 바로가기 */}
      <div className="container" style={{ marginBlock: "var(--space-6)" }}>
        <CategoryTiles items={categoryTiles} label="카테고리 바로가기" />
      </div>

      {/* 상품 그리드 */}
      <WishlistProvider>
        <div className="container" style={{ paddingBottom: 60 }}>
          <RecentlyViewedSection />

          <section style={{ marginBottom: "var(--space-8)" }}>
            <div className="section-header">
              <h2 className="section-header-title">베스트 상품</h2>
              <Link
                href="https://product.posselect.com/"
                className="section-more-link"
                aria-label="베스트 상품 전체보기"
              >
                전체보기 →
              </Link>
            </div>
            <ProductCardGrid products={bestProducts} />
          </section>

          {/* 제휴/스폰서 광고 영역 */}
          {adCampaign && (
            <section style={{ marginBottom: "var(--space-8)" }}>
              <Link href={adCampaign.link} style={{ textDecoration: "none" }}>
                <div
                  className="card blueprint elev-md"
                  style={{
                    background: adCampaign.bgColor,
                    cursor: "pointer",
                    padding: "var(--space-6)",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <BlueprintCorners />
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      right: 0,
                      backgroundColor: "rgba(255,255,255,0.2)",
                      color: "#fff",
                      padding: "4px 8px",
                      fontSize: 12,
                      fontWeight: "bold",
                      borderBottomLeftRadius: 4,
                    }}
                  >
                    AD
                  </div>
                  <div style={{ position: "relative", zIndex: 1 }}>
                    <div style={{ color: "#fff", fontSize: 24, fontWeight: 700, marginBottom: "var(--space-2)" }}>
                      {adCampaign.title}
                    </div>
                    <div style={{ color: "rgba(255,255,255,0.9)", fontSize: 16, marginBottom: "var(--space-4)" }}>
                      {adCampaign.subtitle}
                    </div>
                    <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 12 }}>
                      Sponsored by {adCampaign.sponsorName}
                    </div>
                  </div>
                </div>
              </Link>
            </section>
          )}

          <section>
            <div className="section-header">
              <h2 className="section-header-title">신상품</h2>
              <Link
                href="https://product.posselect.com/?sort=latest"
                className="section-more-link"
                aria-label="신상품 전체보기"
              >
                전체보기 →
              </Link>
            </div>
            <ProductCardGrid products={newProducts} />
          </section>

          {/* 카테고리별 상품 */}
          {Object.entries(productsByCategory).map(([categoryIdStr, products]) => {
            const categoryId = Number.parseInt(categoryIdStr, 10);
            const categoryName = categoryMap.get(categoryId) || `카테고리 ${categoryId}`;
            if (products.length === 0) return null;

            return (
              <section key={categoryId} style={{ marginTop: "var(--space-8)" }}>
                <div className="section-header">
                  <h2 className="section-header-title">{categoryName}</h2>
                  <Link
                    href={`https://product.posselect.com/?category=${categoryId}`}
                    className="section-more-link"
                    aria-label={`${categoryName} 전체보기`}
                  >
                    전체보기 →
                  </Link>
                </div>
                <ProductCardGrid products={products} />
              </section>
            );
          })}
        </div>
      </WishlistProvider>

      <HomeQuickMenu />
    </main>
  );
}
