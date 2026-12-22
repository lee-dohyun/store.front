import { afterEach, describe, expect, it, vi } from "vitest";
import { getNotice, getNotices } from "./api";

function mockFetch(status: number, body: unknown = {}) {
  const fn = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("공지 조회(gateway#417)", () => {
  it("캐시하지 않고 클러스터 안의 auth-api 에서 읽는다 — 게시한 글이 바로 보여야 한다", async () => {
    const fn = mockFetch(200, []);
    await getNotices();
    expect(fn.mock.calls[0][0]).toBe("http://auth-api.customer.svc.cluster.local:8080/api/notices");
    expect(fn.mock.calls[0][1].cache).toBe("no-store");
  });

  it("404 만 없는 글(null)이고, 5xx 는 던진다(store.front#117)", async () => {
    mockFetch(404);
    expect(await getNotice("8")).toBeNull();
    mockFetch(503);
    await expect(getNotice("9")).rejects.toThrow("503");
    await expect(getNotices()).rejects.toThrow("503");
  });

  it.each(["abc!", "..%2Fadmin", "../admin/notices", ""])("글 주소가 아닌 값(%s)은 API 를 부르지 않는다", async (id) => {
    const fn = mockFetch(200);
    expect(await getNotice(id)).toBeNull();
    expect(fn).not.toHaveBeenCalled();
  });
});
