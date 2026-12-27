import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BannerCarousel from "./BannerCarousel";

const banners = [
  { id: 1, title: "Banner 1", subtitle: "sub1", imageUrl: null, link: "/a", bgColor: "#111" },
  { id: 2, title: "Banner 2", subtitle: "sub2", imageUrl: null, link: "/b", bgColor: "#222" },
  { id: 3, title: "Banner 3", subtitle: "sub3", imageUrl: null, link: "/c", bgColor: "#333" },
];

function swipe(container: HTMLElement, startX: number, endX: number) {
  const el = container.firstElementChild as HTMLElement;
  fireEvent.pointerDown(el, { clientX: startX, pointerId: 1 });
  fireEvent.pointerMove(el, { clientX: endX, pointerId: 1 });
  fireEvent.pointerUp(el, { clientX: endX, pointerId: 1 });
}

/** jsdom 에는 matchMedia 가 없다. 「동작 줄이기」 설정과, 화면을 보는 도중의 변경을 흉내 낸다. */
function mockReducedMotion(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return matches;
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  return (next: boolean) => {
    matches = next;
    listeners.forEach((fn) => fn());
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  mockReducedMotion(false);
  // Element.setPointerCapture/releasePointerCapture are not implemented in jsdom.
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("BannerCarousel", () => {
  it("keeps deterministic SSR order without post-hydration shuffle flash", () => {
    const ssrHtml = renderToString(<BannerCarousel initialBanners={banners} />);
    expect(ssrHtml).toContain("Banner 1");

    render(<BannerCarousel initialBanners={banners} />);
    expect(screen.getByText("Banner 1")).toBeInTheDocument();
  });

  it("moves to the next banner on a left swipe", () => {
    const { container } = render(<BannerCarousel initialBanners={banners} />);
    expect(screen.getByText("Banner 1")).toBeInTheDocument();

    swipe(container, 300, 100);

    expect(screen.getByText("Banner 2")).toBeInTheDocument();
  });

  it("moves to the previous banner on a right swipe", () => {
    const { container } = render(<BannerCarousel initialBanners={banners} />);

    swipe(container, 100, 300);
    expect(screen.getByText("Banner 3")).toBeInTheDocument();

    swipe(container, 300, 100);
    expect(screen.getByText("Banner 1")).toBeInTheDocument();
  });

  it("ignores drags shorter than the swipe threshold", () => {
    const { container } = render(<BannerCarousel initialBanners={banners} />);
    swipe(container, 200, 210);
    expect(screen.getByText("Banner 1")).toBeInTheDocument();
  });

  it("suppresses navigation click after a swipe gesture", () => {
    const { container } = render(<BannerCarousel initialBanners={banners} />);
    const link = container.querySelector("a") as HTMLAnchorElement;

    swipe(container, 300, 100);

    const clickEvent = new MouseEvent("click", { bubbles: true, cancelable: true });
    link.dispatchEvent(clickEvent);

    expect(clickEvent.defaultPrevented).toBe(true);
  });

  it("supports desktop Prev and Next buttons", () => {
    render(<BannerCarousel initialBanners={banners} />);
    expect(screen.getByText("Banner 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "다음 배너" }));
    expect(screen.getByText("Banner 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "이전 배너" }));
    expect(screen.getByText("Banner 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "이전 배너" }));
    expect(screen.getByText("Banner 3")).toBeInTheDocument();
  });

  it("pauses auto-rotation on hover and focus, and resumes on leave/blur", () => {
    const { container } = render(<BannerCarousel initialBanners={banners} />);
    const root = container.firstElementChild as HTMLElement;

    // Hover pauses rotation
    fireEvent.mouseEnter(root);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText("Banner 1")).toBeInTheDocument();

    // Mouse leave resumes rotation
    fireEvent.mouseLeave(root);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Banner 2")).toBeInTheDocument();

    // Focus pauses rotation
    fireEvent.focus(screen.getByRole("button", { name: "다음 배너" }));
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText("Banner 2")).toBeInTheDocument();

    // Moving focus outside resumes rotation
    fireEvent.blur(screen.getByRole("button", { name: "다음 배너" }), { relatedTarget: document.body });
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Banner 3")).toBeInTheDocument();
  });

  it("toggles explicit pause/play button (WCAG 2.2.2)", () => {
    render(<BannerCarousel initialBanners={banners} />);
    const pauseBtn = screen.getByRole("button", { name: "배너 자동 재생 일시정지" });
    expect(pauseBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(pauseBtn);
    const playBtn = screen.getByRole("button", { name: "배너 자동 재생" });
    expect(playBtn).toHaveAttribute("aria-pressed", "true");

    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(screen.getByText("Banner 1")).toBeInTheDocument();

    fireEvent.click(playBtn);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Banner 2")).toBeInTheDocument();
  });

  it("does not auto-rotate under prefers-reduced-motion until the user presses play", () => {
    mockReducedMotion(true);
    render(<BannerCarousel initialBanners={banners} />);

    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(screen.getByText("Banner 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "배너 자동 재생" }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Banner 2")).toBeInTheDocument();
  });

  it("stops rotating when prefers-reduced-motion is turned on while viewing", () => {
    const setReducedMotion = mockReducedMotion(false);
    render(<BannerCarousel initialBanners={banners} />);

    act(() => setReducedMotion(true));
    act(() => {
      vi.advanceTimersByTime(15000);
    });
    expect(screen.getByText("Banner 1")).toBeInTheDocument();
  });

  it("resets the 5s auto-rotation timer when clicking a dot, clicking Prev/Next, or swiping", () => {
    const { container } = render(<BannerCarousel initialBanners={banners} />);

    // Advance 4s, click Next -> should NOT auto-advance after only 1s more
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    fireEvent.click(screen.getByRole("button", { name: "다음 배너" }));
    expect(screen.getByText("Banner 2")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText("Banner 2")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("Banner 3")).toBeInTheDocument();

    // Advance 4s, click dot 1 -> should reset timer
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    fireEvent.click(screen.getByRole("button", { name: "배너 1 보기" }));
    expect(screen.getByText("Banner 1")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText("Banner 1")).toBeInTheDocument();

    // Swipe -> should also reset timer
    swipe(container, 300, 100);
    expect(screen.getByText("Banner 2")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.getByText("Banner 2")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText("Banner 3")).toBeInTheDocument();
  });
});
