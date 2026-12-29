import BusinessInquiryForm from "@/components/BusinessInquiryForm";
import { pageMetadata } from "@/lib/site";

// 폼 제출이 client 이벤트라 화면은 BusinessInquiryForm 에 두고, 메타데이터만 서버에서 낸다(store.front#103).
export const metadata = pageMetadata({ title: "광고 문의", path: "/ads" });

export default function AdsPage() {
  return (
    <BusinessInquiryForm
      type="ADVERTISING"
      title="광고 문의"
      description="다양한 고객층을 타겟으로 효과적인 광고 캠페인을 진행해보세요."
      companyLabel="회사명/브랜드명"
      companyPlaceholder="회사명 또는 브랜드명을 입력해주세요"
      contentLabel="광고 목적 및 내용"
      contentPlaceholder="진행하고자 하는 광고의 목적, 예산 규모, 기간 등을 적어주세요."
      submitLabel="광고 문의하기"
      privacyPurpose="광고 문의 확인, 상담, 답변 연락"
    />
  );
}
