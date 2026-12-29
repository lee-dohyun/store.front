import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

function makeRequest(cookieHeader?: string): NextRequest {
  return new NextRequest("https://www.posselect.com/api/recently-viewed", {
    headers: cookieHeader ? { cookie: cookieHeader } : undefined,
  });
}

describe("GET /api/recently-viewed", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns an empty array without calling product-api when cookie is missing", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await GET(makeRequest());

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(await res.json()).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns resolved products in cookie order with private no-store header", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith("/api/products/12")) {
        return new Response(
          JSON.stringify({
            id: 12,
            name: "감귤",
            price: 12000,
            stockQuantity: 5,
            images: [{ imageUrl: "https://image.posselect.com/12.png" }],
          }),
          { status: 200 },
        );
      }
      if (url.endsWith("/api/products/7")) {
        return new Response(null, { status: 404 });
      }
      return new Response(
        JSON.stringify({
          id: 3,
          name: "사과",
          price: 8000,
          stockQuantity: 0,
          images: [],
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await GET(makeRequest("posselect_rv=12.7.3"));

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(await res.json()).toEqual([
      {
        id: 12,
        name: "감귤",
        price: 12000,
        stockQuantity: 5,
        thumbnailUrl: "https://image.posselect.com/12.png",
        listPrice: null,
        ratingAvg: null,
        reviewCount: null,
        shippingBadge: null,
        freeShipping: false,
        brand: null,
      },
      {
        id: 3,
        name: "사과",
        price: 8000,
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
