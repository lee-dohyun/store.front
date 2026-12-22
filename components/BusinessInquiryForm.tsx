"use client";

import { useRef, useState } from "react";
import { Field, Input, Textarea, Button } from "@posselect/ui";

/** auth.api BusinessInquiryType 과 같은 값(gateway Wiki Glossary §6-4). */
export type BusinessInquiryType = "PARTNERSHIP" | "ADVERTISING";

export interface BusinessInquiryFormProps {
  type: BusinessInquiryType;
  title: string;
  description: string;
  companyLabel: string;
  companyPlaceholder: string;
  contentLabel: string;
  contentPlaceholder: string;
  submitLabel: string;
  /** 개인정보 이용 목적. 폼마다 다르다. */
  privacyPurpose: string;
}

const FIELDS = ["companyName", "contactName", "phone", "email", "content", "website"] as const;

function errorMessage(status: number): string {
  if (status === 400) return "입력한 내용을 확인해 주세요. 연락처와 이메일 형식이 맞는지 살펴봐 주세요.";
  if (status === 429) return "짧은 시간에 여러 번 접수했습니다. 1분쯤 뒤에 다시 시도해 주세요.";
  return "문의를 접수하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
}

/**
 * 입점·광고 문의 폼(gateway#412).
 *
 * 브라우저에서 같은 출처의 `/api/business-inquiries` 로 직접 보낸다. 게이트웨이가 이 경로의 POST 만
 * auth-api 로 넘긴다 — **Server Action / route handler 로 바꾸면 403 이 된다**(AGENTS.md 함정 2).
 */
export default function BusinessInquiryForm(props: BusinessInquiryFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [consentError, setConsentError] = useState(false);
  const consentRef = useRef<HTMLInputElement>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  // 응답을 못 받고 같은 내용을 다시 보내면 같은 키를 써서 두 번 접수되지 않게 한다. 내용을 고치면 새 문의다.
  const lastAttempt = useRef<{ content: string; requestId: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    if (!consentRef.current?.checked) {
      setConsentError(true);
      consentRef.current?.focus();
      return;
    }
    const form = new FormData(e.currentTarget);
    const values = Object.fromEntries(FIELDS.map((name) => [name, String(form.get(name) ?? "").trim()]));
    const content = JSON.stringify(values);
    if (lastAttempt.current?.content !== content) {
      lastAttempt.current = { content, requestId: crypto.randomUUID() };
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/business-inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: lastAttempt.current.requestId, type: props.type, ...values, privacyConsent: true }),
      });
      if (res.status !== 201) {
        setError(errorMessage(res.status));
        return;
      }
      const receipt = (await res.json()) as { publicId: string };
      setReceiptId(receipt.publicId);
    } catch {
      setError(errorMessage(0));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main style={{ minHeight: "60vh", background: "var(--color-bg)", color: "var(--color-text)" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px 96px" }}>
        <h1 style={{ marginBottom: 4 }}>{props.title}</h1>
        <p className="text-muted" style={{ fontSize: 13, marginBottom: 32 }}>
          {props.description}
        </p>

        {receiptId ? (
          <div role="status">
            <h2 style={{ fontSize: 18, marginBottom: 8 }}>문의가 접수되었습니다.</h2>
            <p>담당자가 확인한 뒤 남겨 주신 연락처로 연락드리겠습니다.</p>
            <p style={{ marginTop: 16, overflowWrap: "anywhere" }}>
              접수 번호 <strong>{receiptId}</strong>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Field label={props.companyLabel}>
              <Input name="companyName" placeholder={props.companyPlaceholder} maxLength={100} required />
            </Field>
            <Field label="담당자 이름">
              <Input name="contactName" placeholder="담당자 이름을 입력해주세요" maxLength={50} required />
            </Field>
            <Field label="연락처">
              <Input
                name="phone"
                type="tel"
                placeholder="연락처를 입력해주세요"
                minLength={8}
                maxLength={20}
                pattern="[0-9+\(\) \-]{8,20}"
                title="숫자와 하이픈(-)으로 8자 이상 입력해주세요"
                required
              />
            </Field>
            <Field label="이메일">
              <Input name="email" type="email" placeholder="이메일을 입력해주세요" maxLength={254} required />
            </Field>
            <Field label={props.contentLabel}>
              <Textarea name="content" placeholder={props.contentPlaceholder} rows={5} maxLength={5000} required />
            </Field>
            {/* honeypot: 사람 눈과 스크린리더에는 보이지 않는다. 자동 입력 봇이 채우면 서버가 400 으로 거부한다. */}
            <div aria-hidden="true" style={{ display: "none" }}>
              <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>
            <section aria-labelledby="privacy-consent-title">
              <h2 id="privacy-consent-title" style={{ fontSize: 15, marginBottom: 8 }}>
                개인정보 수집·이용 안내
              </h2>
              <ul id="privacy-consent-notice" style={{ fontSize: 13, paddingLeft: 18, marginBottom: 12 }}>
                <li>수집 항목: {props.companyLabel}, 담당자 이름, 연락처, 이메일, {props.contentLabel}</li>
                <li>이용 목적: {props.privacyPurpose}</li>
                <li>보유 기간: 처리 완료 후 1년. 기간이 지나면 지웁니다.</li>
                <li>동의를 거부할 수 있습니다. 다만 동의하지 않으면 문의를 접수할 수 없습니다.</li>
                <li>
                  자세한 내용은{" "}
                  <a href="/privacy" target="_blank" rel="noopener" style={{ textDecoration: "underline" }}>
                    개인정보처리방침(새 창)
                  </a>
                  에서 볼 수 있습니다.
                </li>
              </ul>
              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  ref={consentRef}
                  type="checkbox"
                  aria-required="true"
                  aria-invalid={consentError}
                  aria-describedby={consentError ? "privacy-consent-notice privacy-consent-error" : "privacy-consent-notice"}
                  onChange={(e) => e.target.checked && setConsentError(false)}
                />
                (필수) 개인정보 수집·이용에 동의합니다
              </label>
              {consentError && (
                <p id="privacy-consent-error" role="alert" style={{ color: "var(--color-danger)", marginTop: 8 }}>
                  개인정보 수집·이용에 동의해야 문의를 접수할 수 있습니다.
                </p>
              )}
            </section>
            {error && (
              <p role="alert" style={{ color: "var(--color-danger)" }}>
                {error}
              </p>
            )}
            <div style={{ marginTop: 16 }}>
              <Button type="submit" variant="primary" disabled={submitting} style={{ width: "100%" }}>
                {submitting ? "접수 중..." : props.submitLabel}
              </Button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
