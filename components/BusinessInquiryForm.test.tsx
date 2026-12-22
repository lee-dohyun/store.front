import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import PartnersPage from "@/app/partners/page";
import AdsPage from "@/app/ads/page";
import PrivacyPage from "@/app/privacy/page";

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillCommon() {
  fill("담당자 이름", "홍길동");
  fill("연락처", "02-1234-5678");
  fill("이메일", "hong@example.com");
}

function mockFetch(...statuses: number[]) {
  const fn = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  for (const status of statuses) {
    fn.mockResolvedValueOnce(new Response(JSON.stringify({ publicId: "receipt-1" }), { status }));
  }
  vi.stubGlobal("fetch", fn);
  return { fn, body: (call: number) => JSON.parse(fn.mock.calls[call][1].body as string) };
}

const consent = () => screen.getByRole("checkbox", { name: "(필수) 개인정보 수집·이용에 동의합니다" });
const submit = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("입점·광고 문의 폼(gateway#412)", () => {
  // 보유 기간은 auth.api BusinessInquiryService 의 삭제 기준과 같아야 한다.
  it("폼 안내와 처리방침이 같은 보유 기간을 말한다", () => {
    render(<PartnersPage />);
    expect(screen.getByText(/보유 기간: 처리 완료 후 1년/)).toBeInTheDocument();
    cleanup();
    render(<PrivacyPage />);
    expect(screen.getByText(/입점·광고 문의 기록은 처리 완료 후 1년 동안 보관한 뒤 파기합니다/)).toBeInTheDocument();
    expect(screen.getByText("시행일자 2026. 12. 29.")).toBeInTheDocument();
  });

  it("입점 문의를 서버로 보내고 접수 번호를 보여 준다", async () => {
    const { fn, body } = mockFetch(201);
    render(<PartnersPage />);
    fill("회사명", " 테스트상사 ");
    fillCommon();
    fill("문의 내용", "입점하고 싶습니다");
    fireEvent.click(consent());
    submit("문의 접수하기");

    expect(await screen.findByText("receipt-1")).toBeInTheDocument();
    expect(fn.mock.calls[0][0]).toBe("/api/business-inquiries");
    expect(fn.mock.calls[0][1].method).toBe("POST");
    expect(body(0)).toEqual({
      requestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      type: "PARTNERSHIP",
      companyName: "테스트상사",
      contactName: "홍길동",
      phone: "02-1234-5678",
      email: "hong@example.com",
      content: "입점하고 싶습니다",
      website: "",
      privacyConsent: true,
    });
  });

  it.each([
    ["입점", PartnersPage, "회사명", "문의 내용", "문의 접수하기"],
    ["광고", AdsPage, "회사명/브랜드명", "광고 목적 및 내용", "광고 문의하기"],
  ])("%s 문의는 개인정보 동의가 기본 해제이고, 동의하지 않으면 보내지 않는다", async (_, Page, company, content, button) => {
    const { fn } = mockFetch(201);
    render(<Page />);
    fill(company, "테스트상사");
    fillCommon();
    fill(content, "문의합니다");
    expect(consent()).not.toBeChecked();
    expect(screen.getByRole("link", { name: /개인정보처리방침/ })).toHaveAttribute("href", "/privacy");

    submit(button);
    expect(screen.getByRole("alert")).toHaveTextContent("동의해야 문의를 접수할 수 있습니다");
    expect(consent()).toHaveFocus();
    expect(consent()).toBeInvalid();
    expect(fn).not.toHaveBeenCalled();

    fireEvent.click(consent());
    expect(screen.queryByRole("alert")).toBeNull();
    submit(button);
    expect(await screen.findByText("receipt-1")).toBeInTheDocument();
  });

  it("실패하면 입력을 지우지 않고, 같은 내용은 같은 키로·고친 내용은 새 키로 다시 보낸다", async () => {
    const { fn, body } = mockFetch(503, 429, 201);
    render(<AdsPage />);
    fill("회사명/브랜드명", "테스트상사");
    fillCommon();
    fill("광고 목적 및 내용", "배너 광고");
    fireEvent.click(consent());
    submit("광고 문의하기");

    expect(await screen.findByRole("alert")).toHaveTextContent("문의를 접수하지 못했습니다");
    expect(screen.getByLabelText("광고 목적 및 내용")).toHaveValue("배너 광고");

    submit("광고 문의하기");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("1분쯤 뒤에"));

    fill("광고 목적 및 내용", "배너 광고 2주");
    submit("광고 문의하기");
    await screen.findByText("receipt-1");

    expect(fn).toHaveBeenCalledTimes(3);
    expect(body(0).type).toBe("ADVERTISING");
    expect(body(1).requestId).toBe(body(0).requestId);
    expect(body(2).requestId).not.toBe(body(0).requestId);
  });
});
