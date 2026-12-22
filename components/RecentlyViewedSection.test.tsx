import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { WishlistProvider } from "./Wishlist";
import RecentlyViewedSection from "./RecentlyViewedSection";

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

function clearCookie(name: string) {
  document.cookie = `${name}=; max-age=0; path=/`;
}

describe("RecentlyViewedSection", () => {
  beforeEach(() => {
    clearCookie("posselect_rv");
  });

  afterEach(() => {
    cleanup();
    clearCookie("posselect_rv");
    vi.unstubAllGlobals();
  });

  it("does not fetch and renders nothing when posselect_rv cookie is absent", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<RecentlyViewedSection />);

    // Effect settles without calling /api/recently-viewed
    await Promise.resolve();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(container.querySelector("#recently-viewed")).toBeNull();
  });

  it("does not fetch when posselect_rv cookie contains no valid numeric IDs", async () => {
    document.cookie = "posselect_rv=abc.0.-5; path=/";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<RecentlyViewedSection />);

    await Promise.resolve();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(container.querySelector("#recently-viewed")).toBeNull();
  });

  it("fetches /api/recently-viewed and renders product cards with wishlist buttons when cookie has valid IDs", async () => {
    document.cookie = "posselect_rv=12.3; path=/";
    const fetchMock = vi.fn(async (url: string) => {
      if (url === "/api/wishlists/product-ids") {
        return new Response(JSON.stringify([12]), { status: 200 });
      }
      if (url === "/api/recently-viewed") {
        return new Response(
          JSON.stringify([
            {
              id: 12,
              name: "제주 감귤",
              price: 15000,
              stockQuantity: 10,
              thumbnailUrl: "https://image.posselect.com/citrus.png",
            },
            {
              id: 3,
              name: "품절 상품",
              price: 9900,
              stockQuantity: 0,
              thumbnailUrl: null,
            },
          ]),
          { status: 200 },
        );
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <WishlistProvider>
        <RecentlyViewedSection />
      </WishlistProvider>,
    );

    expect(await screen.findByRole("heading", { name: "최근 본 상품" })).toBeInTheDocument();
    expect(screen.getByText("제주 감귤")).toBeInTheDocument();
    expect(screen.getByText("15,000원")).toBeInTheDocument();
    expect(screen.getByText("품절 상품")).toBeInTheDocument();
    expect(screen.getByText("품절")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "제주 감귤 찜 해제" })).toHaveAttribute("aria-pressed", "true");
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/recently-viewed",
      expect.objectContaining({ credentials: "same-origin" }),
    );
  });

  it("renders nothing without throwing when /api/recently-viewed fails", async () => {
    document.cookie = "posselect_rv=12; path=/";
    const fetchMock = vi.fn(async () => new Response(null, { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(<RecentlyViewedSection />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(container.querySelector("#recently-viewed")).toBeNull();
  });
});
