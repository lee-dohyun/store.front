"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { BlueprintCorners } from "@posselect/ui";

interface Banner {
  id: number;
  title: string;
  subtitle: string;
  imageUrl: string | null;
  link: string;
  bgColor: string;
}

const SWIPE_THRESHOLD_PX = 50;
const AUTO_ROTATE_INTERVAL_MS = 5000;

// 배너 색은 관리자가 정한 값(DB)이라 밝을 수 있다(highlight-600 위 흰 글자는 4.1:1). 흰 글자가 읽히도록 조금 어둡게 깐다.
const heroBackground = (bgColor: string) => `color-mix(in srgb, ${bgColor} 85%, black)`;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const subscribeReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/**
 * 메인 페이지 프로모션 배너 캐러셀.
 *
 * 기존 클라이언트 랜덤 셔플은 하이드레이션 직후 배너가 바뀌며 깜박임(flash)을 유발해 제거하고
 * SSR 과 동일한 결정론적 순서를 유지한다. WCAG 2.2.2 자동 회전 제어 기준을 충족하기 위해
 * 데스크톱 이전/다음 버튼, hover/focus 일시정지, 명시적 재생/일시정지 토글을 제공하며
 * 사용자의 모든 조작(점/스와이프/이전/다음) 시 5초 타이머를 초기화한다.
 * 기기에서 「동작 줄이기」를 켜면 멈춘 채로 시작하고, 재생 버튼을 직접 눌렀을 때만 넘어간다(store.front#135).
 *
 * @author leedohyun
 * @since 2026-12-25
 * @see {@link https://github.com/lee-dohyun/store.front/issues/137}
 */
export default function BannerCarousel({ initialBanners }: { initialBanners: Banner[] }) {
  const banners = initialBanners;
  const [currentIndex, setCurrentIndex] = useState(0);
  // null 이면 사용자가 아직 고르지 않은 것이라 기기 설정을 따른다.
  const [pausedByUser, setPausedByUser] = useState<boolean | null>(null);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
  const isPaused = pausedByUser ?? prefersReducedMotion;
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [timerResetKey, setTimerResetKey] = useState(0);
  const dragStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);

  useEffect(() => {
    if (banners.length <= 1 || isPaused || isHovered || isFocused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, AUTO_ROTATE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [banners.length, isPaused, isHovered, isFocused, timerResetKey]);

  const goToIndex = (index: number) => {
    setCurrentIndex(index);
    setTimerResetKey((k) => k + 1);
  };

  const goToRelative = (offset: number) => {
    setCurrentIndex((prev) => (prev + offset + banners.length) % banners.length);
    setTimerResetKey((k) => k + 1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
    didSwipe.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    if (Math.abs(e.clientX - dragStartX.current) > 10) {
      didSwipe.current = true;
    }
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const diff = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(diff) > SWIPE_THRESHOLD_PX) {
      goToRelative(diff < 0 ? 1 : -1);
    }
  };

  const handleLinkClick = (e: React.MouseEvent) => {
    if (didSwipe.current) {
      e.preventDefault();
      didSwipe.current = false;
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsFocused(false);
    }
  };

  const stopControlPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  };

  if (banners.length === 0) return null;

  const safeIndex = currentIndex % banners.length;
  const currentBanner = banners[safeIndex];
  const hasMultiple = banners.length > 1;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="프로모션 배너"
      style={{ position: "relative", overflow: "hidden", borderRadius: "var(--radius-lg)", touchAction: "pan-y" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={handleBlur}
    >
      <Link href={currentBanner.link} style={{ textDecoration: "none" }} onClick={handleLinkClick} draggable={false}>
        <div
          className="card blueprint elev-md hero"
          style={{ background: heroBackground(currentBanner.bgColor), cursor: "pointer", transition: "background-color 0.5s ease" }}
        >
          <BlueprintCorners />
          <div className="hero-title" style={{ color: "#fff", position: "relative", zIndex: 10 }}>
            {currentBanner.title}
          </div>
          <div className="hero-sub" style={{ color: "#fff", position: "relative", zIndex: 10 }}>
            {currentBanner.subtitle}
          </div>
          {currentBanner.imageUrl && (
            <div className="hero-image">
              {/* key 가 없으면 다음 사진이 올 때까지 앞 배너의 사진이 남는다. */}
              <Image
                key={currentBanner.id}
                src={currentBanner.imageUrl}
                alt=""
                fill
                sizes="(max-width: 1200px) 100vw, 1200px"
                // 첫 배너 사진은 첫 화면에서 가장 큰 콘텐츠(LCP)라 지연 로딩하지 않는다.
                preload={safeIndex === 0}
              />
            </div>
          )}
        </div>
      </Link>

      {hasMultiple && (
        <>
          <button
            type="button"
            className="hero-nav hero-nav-prev"
            aria-label="이전 배너"
            onPointerDown={stopControlPointerDown}
            onClick={() => goToRelative(-1)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <button
            type="button"
            className="hero-nav hero-nav-next"
            aria-label="다음 배너"
            onPointerDown={stopControlPointerDown}
            onClick={() => goToRelative(1)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>

          <div className="hero-controls">
            {banners.map((_, idx) => (
              <button
                key={idx}
                onPointerDown={stopControlPointerDown}
                onClick={(e) => {
                  e.preventDefault();
                  goToIndex(idx);
                }}
                type="button"
                className="hero-dot"
                aria-current={safeIndex === idx}
                aria-label={`배너 ${idx + 1} 보기`}
              />
            ))}
          </div>

          <button
            type="button"
            className="hero-play-toggle"
            aria-pressed={isPaused}
            aria-label={isPaused ? "배너 자동 재생" : "배너 자동 재생 일시정지"}
            onPointerDown={stopControlPointerDown}
            onClick={() => setPausedByUser(!isPaused)}
          >
            {isPaused ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="6 4 20 12 6 20 6 4" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            )}
          </button>
        </>
      )}
    </div>
  );
}
