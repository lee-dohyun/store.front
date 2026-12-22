import { cache } from "react";
import { fetchAuthApi, fetchAuthApiOrNull } from "@/lib/auth-api";
import type { Notice, NoticeSummary } from "./data";

/** 게시된 공지, 최신 게시일부터. */
export function getNotices(): Promise<NoticeSummary[]> {
  return fetchAuthApi<NoticeSummary[]>("/api/notices");
}

/** 없는 글·비공개 글은 null. 메타데이터와 본문이 한 요청에서 같이 부르므로 요청 안에서만 한 번으로 합친다. */
export const getNotice = cache(async (publicId: string): Promise<Notice | null> => {
  // 옛 번호(1~9) 또는 UUID 만 글 주소다. 그 밖의 값은 API 경로에 끼워 넣지 않는다.
  if (!/^[0-9a-f-]{1,36}$/i.test(publicId)) return null;
  return fetchAuthApiOrNull<Notice>(`/api/notices/${publicId}`);
});
