import type { MetadataRoute } from "next";
import { getNotices } from "@/app/notices/api";
import { getPublicGuides } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

/**
 * /sitemap.xml - 이 호스트(www.posselect.com)의 공개 페이지(gateway#332).
 *
 * 상품 상세는 product.posselect.com 에 있으므로 그 호스트의 /sitemap.xml 에 들어 있다. 검색엔진은
 * 사이트맵 안의 주소가 사이트맵과 같은 호스트여야 받아들이므로 여기 섞지 않고, public/robots.txt 에
 * 두 사이트맵을 모두 적어 알린다.
 * 비공개 화면(/profile)과 내부 경로(/api, /health)는 넣지 않는다. lastModified 는 공지 날짜처럼
 * 실제 ISO 날짜 데이터가 있을 때만 넣는다.
 *
 * @author leedohyun
 * @since 2026-12-25
 * @see {@link https://github.com/lee-dohyun/store.front/issues/137}
 */
// 빌드 중에는 auth-api 에 닿지 않는다. 공지를 못 읽으면 공지가 빠진 목록 대신 오류를 낸다(gateway#417).
export const dynamic = "force-dynamic";

const STATIC_PATHS = [
  "/",
  "/notices",
  "/faq",
  "/guide",
  "/shipping",
  "/youth-policy",
  "/safe-trade",
  "/about",
  "/careers",
  "/partners",
  "/ads",
  "/font",
  "/terms",
  "/privacy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [notices, guides] = await Promise.all([getNotices(), getPublicGuides()]);
  return [
    ...STATIC_PATHS.map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: (path === "/" ? "daily" : "monthly") as "daily" | "monthly",
      priority: path === "/" ? 1 : 0.5,
    })),
    ...notices.map((notice) => ({
      url: `${SITE_URL}/notices/${notice.publicId}`,
      lastModified: notice.postedOn,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...guides.map((guide) => ({
      url: `${SITE_URL}/guide/${guide.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
