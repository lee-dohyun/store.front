import { pageMetadata } from "@/lib/site";
import { getNotices } from "./api";
import NoticesList from "./NoticesList";

// 빌드 중에는 auth-api 에 닿지 않는다. 요청마다 서버에서 읽는다(store.front#53, gateway#417).
export const dynamic = "force-dynamic";

// 목록 페이지네이션이 client 상태라 화면은 NoticesList 에 두고, 메타데이터만 서버에서 낸다(store.front#103).
export const metadata = pageMetadata({
  title: "공지사항",
  description: "PosSelect 공지사항 — 배송·점검·약관 변경 안내",
  path: "/notices",
});

export default async function NoticesPage() {
  return <NoticesList notices={await getNotices()} />;
}
