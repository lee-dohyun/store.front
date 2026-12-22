import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@posselect/ui"],
  // 외부에서 호출될 경우, 애플리케이션이 위치한 경로 기준을 명확히 설정
  basePath: "",
  assetPrefix: "/",
  // 이미지 도메인이 있다면 (예: CDN)
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "posselect.com" },
      { protocol: "https", hostname: "image.posselect.com" },
    ],
  },
  // 메인 페이지(`/`)를 런타임 ISR 동적 세그먼트(`/home/main`)로 내부 rewrite 한다(store.front#122).
  // 정적 `app/page.tsx` 는 빌드 타임 프리렌더를 강제해 내부 API 가 없는 CI 빌드가 깨지거나(#53)
  // 빈 HTML 이 구워지지만(#41), 동적 세그먼트 + `generateStaticParams() => []` 조합은
  // 빌드 타임 API 호출 없이 런타임 첫 요청부터 ISR 캐시로 응답한다.
  async rewrites() {
    return [{ source: "/", destination: "/home/main" }];
  },
};

export default nextConfig;