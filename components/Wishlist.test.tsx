import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { WishlistProvider, WishlistButton } from "./Wishlist";

type Call = { url: string; method: string };

/** `/api/wishlists/**` 만 흉내 내는 fetch. 로그인 여부는 응답에 드러나지 않는다. */
function mockFetch({ idsStatus = 200, ids = [] as number[], writeStatus = 200 } = {}) {
  const calls: Call[] = [];
  const fn = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    calls.push({ url, method });
    if (method === "GET") {
      return { ok: idsStatus === 200, status: idsStatus, json: async () => ids } as Response;
    }
    return { ok: writeStatus === 200, status: writeStatus, json: async () => 1, text: async () => "비회원은 100개까지 찜할 수 있습니다." } as Response;
  });
  vi.stubGlobal("fetch", fn);
  return calls;
}

function renderCards(navigate = vi.fn()) {
  render(
    <WishlistProvider navigate={navigate}>
      <WishlistButton productId={1} productName="사과" />
      <WishlistButton productId={2} productName="배" />
    </WishlistProvider>,
  );
  return navigate;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Wishlist", () => {
  it("marks the products the user already wishlisted", async () => {
    const calls = mockFetch({ ids: [2] });
    renderCards();

    await waitFor(() => expect(screen.getByRole("button", { name: "배 찜 해제" })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByRole("button", { name: "사과 찜하기" })).toHaveAttribute("aria-pressed", "false");
    // 카드가 몇 장이든 조회는 한 번이다.
    expect(calls).toEqual([{ url: "/api/wishlists/product-ids", method: "GET" }]);
  });

  it("adds a product to the wishlist on click", async () => {
    const calls = mockFetch({ ids: [] });
    renderCards();
    await waitFor(() => expect(calls).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "사과 찜하기" }));

    await waitFor(() => expect(screen.getByRole("button", { name: "사과 찜 해제" })).toBeInTheDocument());
    expect(calls[1]).toEqual({ url: "/api/wishlists?productId=1", method: "POST" });
  });

  it("removes a wishlisted product on click", async () => {
    const calls = mockFetch({ ids: [2] });
    renderCards();
    const pressed = await screen.findByRole("button", { name: "배 찜 해제" });

    fireEvent.click(pressed);

    await waitFor(() => expect(screen.getByRole("button", { name: "배 찜하기" })).toBeInTheDocument());
    expect(calls[1]).toEqual({ url: "/api/wishlists/2", method: "DELETE" });
  });

  it("sends the user to login only when the session has expired", async () => {
    mockFetch({ idsStatus: 401, writeStatus: 401 });
    const navigate = renderCards();

    fireEvent.click(screen.getByRole("button", { name: "사과 찜하기" }));

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith(
        `https://customer.posselect.com/login?redirect_uri=${encodeURIComponent(window.location.href)}`,
      ),
    );
    expect(screen.getByRole("button", { name: "사과 찜하기" })).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps the heart when the product was already wishlisted elsewhere", async () => {
    const calls = mockFetch({ writeStatus: 409 });
    renderCards();
    await waitFor(() => expect(calls).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "사과 찜하기" }));

    await waitFor(() => expect(calls).toHaveLength(2));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.getByRole("button", { name: "사과 찜 해제" })).toBeInTheDocument();
  });

  it("keeps a heart pressed before the first lookup finishes", async () => {
    let answer: (ids: number[]) => void = () => {};
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) =>
      init?.method
        ? Promise.resolve({ ok: true, status: 200 } as Response)
        : new Promise((resolve) => {
            answer = (ids) => resolve({ ok: true, status: 200, json: async () => ids } as Response);
          }),
    ));
    renderCards();

    fireEvent.click(screen.getByRole("button", { name: "사과 찜하기" }));
    answer([2]); // 사과를 누르기 전의 상태

    expect(await screen.findByRole("button", { name: "배 찜 해제" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "사과 찜 해제" })).toBeInTheDocument();
  });

  it("explains the guest limit and puts the heart back", async () => {
    mockFetch({ writeStatus: 422 });
    renderCards();

    fireEvent.click(screen.getByRole("button", { name: "사과 찜하기" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("비회원은 100개까지");
    expect(screen.getByRole("button", { name: "사과 찜하기" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("puts the heart back when the server rejects the change", async () => {
    const calls = mockFetch({ ids: [], writeStatus: 500 });
    renderCards();
    await waitFor(() => expect(calls).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "사과 찜하기" }));

    await waitFor(() => expect(calls).toHaveLength(2));
    await waitFor(() => expect(screen.getByRole("button", { name: "사과 찜하기" })).toHaveAttribute("aria-pressed", "false"));
  });
});
