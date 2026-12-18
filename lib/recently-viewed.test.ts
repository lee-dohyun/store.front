import { afterEach, describe, expect, it, vi } from "vitest";
import { getRecentlyViewedProducts, parseRecentlyViewedIds } from "./recently-viewed";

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

  it("keeps cookie order, maps the first image and skips 404 and failing products", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("/api/products/3")) return respond(200, { id: 3, name: "C", price: 300, stockQuantity: 0, images: [] });
        if (url.endsWith("/api/products/7")) return respond(404);
        if (url.endsWith("/api/products/8")) return respond(500);
        return respond(200, { id: 12, name: "A", price: 1200, stockQuantity: 4, images: [{ imageUrl: "https://image.posselect.com/a.png" }] });
      }),
    );

    const products = await getRecentlyViewedProducts([12, 7, 8, 3]);

    expect(products).toEqual([
      { id: 12, name: "A", price: 1200, stockQuantity: 4, thumbnailUrl: "https://image.posselect.com/a.png" },
      { id: 3, name: "C", price: 300, stockQuantity: 0, thumbnailUrl: null },
    ]);
  });
});
