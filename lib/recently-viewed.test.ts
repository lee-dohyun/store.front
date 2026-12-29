import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getRecentlyViewedProducts,
  parseRecentlyViewedIds,
  readRecentlyViewedCookie,
} from "./recently-viewed";

describe("readRecentlyViewedCookie", () => {
  it("extracts posselect_rv value from a cookie string", () => {
    expect(readRecentlyViewedCookie("foo=1; posselect_rv=12.7.3; bar=2")).toBe("12.7.3");
  });

  it("ignores similarly prefixed cookie names and returns undefined when absent", () => {
    expect(readRecentlyViewedCookie("posselect_rv_extra=99; other=1")).toBeUndefined();
    expect(readRecentlyViewedCookie("")).toBeUndefined();
  });

  it("decodes URI-encoded values and falls back on malformed encoding", () => {
    expect(readRecentlyViewedCookie("posselect_rv=12%2E7")).toBe("12.7");
    expect(readRecentlyViewedCookie("posselect_rv=%E0%A4%A")).toBe("%E0%A4%A");
  });
});

describe("parseRecentlyViewedIds", () => {
  it("returns ids in cookie order (most recent first)", () => {
    expect(parseRecentlyViewedIds("12.7.3")).toEqual([12, 7, 3]);
  });

  it("returns empty for a missing or empty cookie", () => {
    expect(parseRecentlyViewedIds(undefined)).toEqual([]);
    expect(parseRecentlyViewedIds("")).toEqual([]);
  });

  it("ignores tampered parts, zero and duplicates", () => {
    expect(parseRecentlyViewedIds("5.abc.0.-1.5.1e3.9")).toEqual([5, 9]);
  });

  it("caps the number of ids", () => {
    expect(parseRecentlyViewedIds("1.2.3.4.5", 3)).toEqual([1, 2, 3]);
  });
});

describe("getRecentlyViewedProducts", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function respond(status: number, body?: unknown) {
    return new Response(body === undefined ? null : JSON.stringify(body), { status });
  }

  it("keeps cookie order, maps the first image and display fields, and skips 404 and failing products", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("/api/products/3")) return respond(200, { id: 3, name: "C", price: 300, stockQuantity: 0, images: [] });
        if (url.endsWith("/api/products/7")) return respond(404);
        if (url.endsWith("/api/products/8")) return respond(500);
        return respond(200, {
          id: 12,
          name: "A",
          price: 1200,
          listPrice: 1500,
          ratingAvg: 4.5,
          reviewCount: 10,
          shippingBadge: "최적 배송",
          freeShipping: true,
          brand: "포스셀렉트",
          stockQuantity: 4,
          images: [{ imageUrl: "https://image.posselect.com/a.png" }],
        });
      }),
    );

    const products = await getRecentlyViewedProducts([12, 7, 8, 3]);

    expect(products).toEqual([
      {
        id: 12,
        name: "A",
        price: 1200,
        stockQuantity: 4,
        thumbnailUrl: "https://image.posselect.com/a.png",
        listPrice: 1500,
        ratingAvg: 4.5,
        reviewCount: 10,
        shippingBadge: "최적 배송",
        freeShipping: true,
        brand: "포스셀렉트",
      },
      {
        id: 3,
        name: "C",
        price: 300,
        stockQuantity: 0,
        thumbnailUrl: null,
        listPrice: null,
        ratingAvg: null,
        reviewCount: null,
        shippingBadge: null,
        freeShipping: false,
        brand: null,
      },
    ]);
  });
});
