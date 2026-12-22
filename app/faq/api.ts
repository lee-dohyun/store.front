import { fetchAuthApi } from "@/lib/auth-api";
import type { Faq } from "./data";

/** 게시된 FAQ, 직원이 정한 표시 순서대로. */
export function getFaqs(): Promise<Faq[]> {
  return fetchAuthApi<Faq[]>("/api/faqs");
}
