/**
 * auth-api 공개 조회(공지사항·FAQ, gateway#417). 게이트웨이를 거치지 않고 클러스터 안에서 직접 부른다 —
 * NetworkPolicy `allow-auth-api` 에 store-front 가 있어야 한다(AGENTS.md 함정 1).
 *
 * 캐시하지 않는다: 직원이 게시한 글이 다음 요청부터 보여야 한다. 부르는 페이지는 `force-dynamic` 이어야 한다 —
 * 빌드 중에는 이 주소에 닿지 않는다(store.front#53).
 */
async function request(path: string): Promise<Response> {
  const baseUrl = process.env.AUTH_API_URL || "http://auth-api.customer.svc.cluster.local:8080";
  return fetch(`${baseUrl}${path}`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
}

/** 404 만 null 이다. 그 밖의 실패는 던진다 — 일시 장애가 404 로 둔갑하면 검색 색인에서 지워진다(store.front#117). */
export async function fetchAuthApiOrNull<T>(path: string): Promise<T | null> {
  const res = await request(path);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to fetch from auth.api: ${res.status} ${path}`);
  return (await res.json()) as T;
}

export async function fetchAuthApi<T>(path: string): Promise<T> {
  const data = await fetchAuthApiOrNull<T>(path);
  if (data === null) throw new Error(`Failed to fetch from auth.api: 404 ${path}`);
  return data;
}
