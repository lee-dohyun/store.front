import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import HomePage, {
  dynamicParams,
  generateStaticParams,
  metadata,
  revalidate,
} from "./page";

const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/BannerCarousel", () => ({
  default: () => <div data-testid="banner-carousel" />,
}));

vi.mock("@/components/HomeQuickMenu", () => ({
  default: () => <div data-testid="home-quick-menu" />,
}));

vi.mock("@/components/RecentlyViewedSection", () => ({
  default: () => <div data-testid="recently-viewed-client" />,
}));

vi.mock("@/components/Wishlist", () => ({
  WishlistProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  WishlistButton: ({ productName }: { productName: string }) => (
    <button type="button" aria-label={`${productName} 찜하기`} />
  ),
}));

function mockProductApi(overrides: Partial<Record<string, Response>> = {}) {
  const fn = vi.fn(async (url: string) => {
    for (const [suffix, response] of Object.entries(overrides)) {
      if (url.includes(suffix) && response) return response;
    }
    if (url.includes("/api/products/main/best")) {
      return new Response(
        JSON.stringify([
          { id: 101, categoryId: 1, name: "유기농 사과", price: 18000, stockQuantity: 5, thumbnailUrl: null },
        ]),
        { status: 200 },
      );
    }
    if (url.includes("/api/products/main/new")) {
      return new Response(
        JSON.stringify([
          { id: 102, categoryId: 1, name: "신선 딸기", price: 22000, stockQuantity: 3, thumbnailUrl: null },
        ]),
        { status: 200 },
      );
    }
    if (url.includes("/api/products/main/by-category")) {
      return new Response(
        JSON.stringify({
          "1": [{ id: 101, categoryId: 1, name: "유기농 사과", price: 18000, stockQuantity: 5, thumbnailUrl: null }],
        }),
        { status: 200 },
      );
    }
    if (url.includes("/api/categories")) {
      return new Response(JSON.stringify([{ id: 1, name: "식품", parentId: null }]), { status: 200 });
    }
    if (url.includes("/api/products/main/banners")) {
      return new Response(JSON.stringify([]), { status: 200 });
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("HomePage ISR route", () => {
  afterEach(() => {
    cleanup();
    notFoundMock.mockClear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("defers static generation to runtime ISR (empty generateStaticParams, 60s revalidate, canonical '/')", () => {
    expect(revalidate).toBe(60);
    expect(dynamicParams).toBe(true);
    expect(generateStaticParams()).toEqual([]);
    expect(metadata.alternates?.canonical).toBe("/");
  });

  it("calls notFound() for any slot other than 'main'", async () => {
    await expect(HomePage({ params: Promise.resolve({ slot: "unknown" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("renders initial SSR product names, prices, section '전체보기 →' links, and mounts RecentlyViewedSection for 'main'", async () => {
    mockProductApi();

    const element = await HomePage({ params: Promise.resolve({ slot: "main" }) });
    render(element);

    expect(screen.getAllByText("유기농 사과").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("18,000원").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("신선 딸기")).toBeInTheDocument();
    expect(screen.getByText("22,000원")).toBeInTheDocument();
    expect(screen.getByTestId("recently-viewed-client")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "베스트 상품 전체보기" })).toHaveAttribute("href", "https://product.posselect.com/");
    expect(screen.getByRole("link", { name: "신상품 전체보기" })).toHaveAttribute("href", "https://product.posselect.com/?sort=latest");
    expect(screen.getByRole("link", { name: "식품 전체보기" })).toHaveAttribute("href", "https://product.posselect.com/?category=1");
  });

  it("propagates product-api errors instead of rendering an empty store (#41/#53 guard)", async () => {
    mockProductApi({
      "/api/products/main/best": new Response(null, { status: 503, statusText: "Service Unavailable" }),
    });

    await expect(HomePage({ params: Promise.resolve({ slot: "main" }) })).rejects.toThrow(
      /Failed to fetch from product\.api: 503/,
    );
  });

  it("근거 없는 안내 문구를 보여 주지 않는다 (store.front#136)", async () => {
    mockProductApi();
    const { container } = render(await HomePage({ params: Promise.resolve({ slot: "main" }) }));

    expect(container.textContent).not.toMatch(/안전결제 인증|수수료 0%|검수를 통과한 상품만/);
    expect(screen.getByText(/출고 전 취소는 즉시 환불/)).toBeInTheDocument();
  });
});
