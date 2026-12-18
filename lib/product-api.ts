export async function fetchProductApi(path: string, options: RequestInit = {}) {
  const baseUrl = process.env.PRODUCT_API_URL || "http://product-api.customer.svc.cluster.local:8080";
  const url = `${baseUrl}${path}`;
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`Failed to fetch from product.api: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

/** 404 를 null 로 돌려준다(없는 상품을 건너뛰어야 하는 호출용). 그 밖의 실패는 fetchProductApi 와 같이 던진다. */
export async function fetchProductApiOrNull(path: string, options: RequestInit = {}) {
  const baseUrl = process.env.PRODUCT_API_URL || "http://product-api.customer.svc.cluster.local:8080";
  const response = await fetch(`${baseUrl}${path}`, options);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Failed to fetch from product.api: ${response.status} ${response.statusText}`);
  }
  return response.json();
}
