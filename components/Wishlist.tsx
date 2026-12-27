"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

const CUSTOMER_BASE_URL = process.env.NEXT_PUBLIC_CUSTOMER_BASE_URL ?? "https://customer.posselect.com";

interface WishlistState {
  isWishlisted: (productId: number) => boolean;
  toggle: (productId: number) => void;
}

const WishlistContext = createContext<WishlistState | null>(null);

/**
 * 메인 페이지 상품 카드의 찜 상태(gateway#304).
 *
 * 쓰기는 브라우저에서 같은 출처의 `/api/wishlists/**` 로 직접 보낸다. 게이트웨이가 이 경로만
 * product-api 로 넘기고(`product-api-wishlist-home`) 쿠키를 검증해 사용자를 식별한다.
 * **Server Action / route handler 로 바꾸지 말 것** — 이 호스트의 다른 쓰기 요청은 게이트웨이가
 * 전부 403 으로 끊는다(AGENTS.md 함정 2).
 *
 * 로그인하지 않아도 찜할 수 있다(gateway#479). 비회원 찜은 product-api 가 `.posselect.com` 쿠키로
 * 구분하므로 여기서는 회원과 똑같이 호출한다. 조회 성공은 로그인했다는 뜻이 아니다. 401 은 로그인 유지
 * 중에 토큰만 만료됐을 때 오며, 이때만 로그인 화면으로 보낸다.
 */
export function WishlistProvider({
  children,
  navigate = (href: string) => window.location.assign(href),
}: {
  children: ReactNode;
  navigate?: (href: string) => void;
}) {
  const [ids, setIds] = useState<ReadonlySet<number>>(new Set());
  // 첫 조회가 끝나기 전에 누른 상품. 누르기 전 상태를 담은 응답이 하트를 되돌리지 않게 한다.
  const touched = useRef(new Set<number>());
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/wishlists/product-ids", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: number[] | null) => {
        if (cancelled || !Array.isArray(data)) return;
        const pressed = touched.current;
        setIds((prev) => new Set([
          ...data.filter((id) => !pressed.has(id)),
          ...[...prev].filter((id) => pressed.has(id)),
        ]));
      })
      .catch(() => {
        // 찜은 부가 기능이다 — 조회가 안 되면 빈 하트로 두고 페이지는 그대로 쓴다.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = useCallback(
    (productId: number) => {
      const wasWishlisted = ids.has(productId);
      const apply = (wishlisted: boolean) =>
        setIds((prev) => {
          const next = new Set(prev);
          if (wishlisted) next.add(productId);
          else next.delete(productId);
          return next;
        });

      setNotice(null);
      // 먼저 화면을 바꾸고, 서버가 거절하면 되돌린다.
      touched.current.add(productId);
      apply(!wasWishlisted);
      const request = wasWishlisted
        ? fetch(`/api/wishlists/${productId}`, { method: "DELETE", credentials: "include" })
        : fetch(`/api/wishlists?productId=${productId}`, { method: "POST", credentials: "include" });
      request
        .then((res) => {
          // 이미 찜한 상품이면 409 다(다른 탭에서 찜했거나 비회원 찜이 방금 합쳐짐). 원하던 상태라 그대로 둔다.
          if (res.ok || (res.status === 409 && !wasWishlisted)) return;
          apply(wasWishlisted);
          if (res.status === 401) {
            navigate(`${CUSTOMER_BASE_URL}/login?redirect_uri=${encodeURIComponent(window.location.href)}`);
          } else if (res.status === 422) {
            // 비회원 상한. 되돌아간 하트만으로는 이유를 알 수 없다.
            void res.text().then(setNotice);
          }
        })
        .catch(() => apply(wasWishlisted));
    },
    [ids, navigate],
  );

  const value = useMemo<WishlistState>(() => ({ isWishlisted: (id) => ids.has(id), toggle }), [ids, toggle]);

  return (
    <WishlistContext.Provider value={value}>
      {children}
      {notice && (
        <p role="alert" className="wish-notice">
          {notice}
          <button type="button" onClick={() => setNotice(null)}>
            닫기
          </button>
        </p>
      )}
    </WishlistContext.Provider>
  );
}

export function WishlistButton({ productId, productName }: { productId: number; productName: string }) {
  const wishlist = useContext(WishlistContext);
  if (!wishlist) return null;
  const pressed = wishlist.isWishlisted(productId);

  return (
    <button
      type="button"
      className="wish-button"
      aria-pressed={pressed}
      aria-label={`${productName} ${pressed ? "찜 해제" : "찜하기"}`}
      onClick={() => wishlist.toggle(productId)}
    >
      <svg
        width={18}
        height={18}
        viewBox="0 0 24 24"
        fill={pressed ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    </button>
  );
}
