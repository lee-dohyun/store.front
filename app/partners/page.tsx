import BusinessInquiryForm from "@/components/BusinessInquiryForm";
import { pageMetadata } from "@/lib/site";

// 폼 제출이 client 이벤트라 화면은 BusinessInquiryForm 에 두고, 메타데이터만 서버에서 낸다(store.front#103).
export const metadata = pageMetadata({ title: "입점 문의", path: "/partners" });

export default function PartnersPage() {
  return (
    <BusinessInquiryForm
      type="PARTNERSHIP"
      title="입점 문의"
      description="PosSelect와 함께 비즈니스를 키워갈 파트너를 모십니다."
      companyLabel="회사명"
      companyPlaceholder="회사명을 입력해주세요"
      contentLabel="문의 내용"
      contentPlaceholder="취급하시는 주요 상품과 입점 관련 문의사항을 상세히 적어주세요."
      submitLabel="문의 접수하기"
      privacyPurpose="입점 문의 확인, 상담, 답변 연락"
    />
  );
}
