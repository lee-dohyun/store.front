import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import PartnersPage from "@/app/partners/page";
import AdsPage from "@/app/ads/page";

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

const submit = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("입점·광고 문의 폼(gateway#412)", () => {
  it("입점 문의를 서버로 보내고 접수 번호를 보여 준다", async () => {
    const { fn, body } = mockFetch(201);
    render(<PartnersPage />);
    fill("회사명", " 테스트상사 ");
    fillCommon();
    fill("문의 내용", "입점하고 싶습니다");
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
    });
  });

  it("실패하면 입력을 지우지 않고, 같은 내용은 같은 키로·고친 내용은 새 키로 다시 보낸다", async () => {
    const { fn, body } = mockFetch(503, 429, 201);
    render(<AdsPage />);
    fill("회사명/브랜드명", "테스트상사");
    fillCommon();
    fill("광고 목적 및 내용", "배너 광고");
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
