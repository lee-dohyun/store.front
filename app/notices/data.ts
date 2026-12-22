/**
 * 공지사항. 직원이 admin.posselect.com 에서 쓰고 auth.api 가 저장한다(gateway#417).
 * 분류 값은 auth.api NoticeCategory 와 같아야 한다(gateway Wiki Glossary §6-5).
 */
export interface NoticeSummary {
  publicId: string;
  category: "NOTICE" | "EVENT" | "MAINTENANCE";
  title: string;
  postedOn: string; // YYYY-MM-DD
}

export interface Notice extends NoticeSummary {
  body: string;
}

export const NOTICE_CATEGORY_LABEL: Record<NoticeSummary["category"], string> = {
  NOTICE: "공지",
  EVENT: "이벤트",
  MAINTENANCE: "점검",
};
