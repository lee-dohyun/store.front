"use client";

import { QuickMenu } from "@posselect/ui";

const iconProps = {
  width: 21,
  height: 21,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const CartIcon = () => (
  <svg {...iconProps}>
    <circle cx="9" cy="21" r="1" />
    <circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
  </svg>
);

const HeartIcon = () => (
  <svg {...iconProps}>
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

const HeadsetIcon = () => (
  <svg {...iconProps}>
    <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
    <path d="M21 16a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2z" />
    <path d="M3 16a2 2 0 0 0 2 2h1v-5H5a2 2 0 0 0-2 2z" />
  </svg>
);

/**
 * 메인 페이지 플로팅 퀵메뉴. 폭에 따른 전환은 @posselect/ui 의 tokens.css 가 한다 —
 * 768px 이하는 하단 탭바, 769~1339px 는 레일을 숨기고(본문 옆에 여백이 없어 오른쪽 열을 덮는다)
 * 맨 위로 버튼만 남기며, 1340px 이상에서 오른쪽 레일로 보인다.
 *
 * "최근 본 상품"은 퀵메뉴에 넣지 않았다 — 메인 본문의 「최근 본 상품」 영역(`RecentlyViewedSection`)이 맡는다.
 * 그 영역은 posselect-shell 이 남기는 `.posselect.com` 쿠키(상품 ID)를 클라이언트에서 확인한 뒤
 * 값이 있을 때만 `GET /api/recently-viewed` 로 조회한다(store.front#37, #122).
 *
 * "찜 목록"은 회원·비회원 모두 product 의 `/wishlist` 로 보낸다. 회원이면 그 화면이 마이페이지로 넘긴다(gateway#479).
 *
 * @author leedohyun
 * @since 2026-12-25
 * @see {@link https://github.com/lee-dohyun/store.front/issues/137}
 */
export default function HomeQuickMenu({
  navigate = (href: string) => window.location.assign(href),
}: {
  navigate?: (href: string) => void;
}) {
  return (
    <QuickMenu
      items={[
        { icon: <CartIcon />, label: "장바구니", onClick: () => navigate("https://product.posselect.com/cart") },
        { icon: <HeartIcon />, label: "찜 목록", onClick: () => navigate("https://product.posselect.com/wishlist") },
        { icon: <HeadsetIcon />, label: "고객센터", onClick: () => navigate("/faq") },
      ]}
      onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    />
  );
}
