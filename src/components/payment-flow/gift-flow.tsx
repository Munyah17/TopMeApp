"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { redeemGiftVoucher, sendGiftVoucher } from "@/lib/actions/payments";
import { useWalletBalance } from "./use-wallet-balance";

type Tab = "send" | "redeem";
type Step = "form" | "review" | "processing" | "success" | "error";

const ACCENT = "#be185d";
const ACCENT_SOFT = "#fce7f3";

export function GiftFlow({ walletBalance: initialWalletBalance, senderPhone }: { walletBalance: number | null; senderPhone: string | null }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("send");
  const [step, setStep] = useState<Step>("form");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [code, setCode] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [voucherCode, setVoucherCode] = useState<string | null>(null);
  const [redeemedAmount, setRedeemedAmount] = useState<number | null>(null);
  const walletBalance = useWalletBalance(initialWalletBalance);

  const amountNum = parseFloat(amount) || 0;
  const insufficient = walletBalance !== null && amountNum > walletBalance;

  async function submitSend() {
    setBusy(true);
    setErrorMsg(null);
    setStep("processing");
    try {
      const voucher = await sendGiftVoucher(phone.trim(), amountNum, senderPhone ?? undefined);
      setVoucherCode((voucher as { code: string }).code);
      setStep("success");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Could not create the gift voucher.");
      setStep("error");
    } finally {
      setBusy(false);
    }
  }

  async function submitRedeem() {
    setBusy(true);
    setErrorMsg(null);
    setStep("processing");
    try {
      const voucher = await redeemGiftVoucher(code);
      setRedeemedAmount(voucher.amount);
      setStep("success");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Could not redeem that code.");
      setStep("error");
    } finally {
      setBusy(false);
    }
  }

  const showTop = step !== "processing" && step !== "success";

  return (
    <div>
      {showTop && (
        <div className="topbar">
          <button className="backbtn tap" onClick={() => (step === "review" || step === "error" ? setStep("form") : router.back())}>
            <Icon name="chevronL" size={18} stroke={2.2} />
          </button>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 15.5 }}>Gift Voucher</div>
          </div>
        </div>
      )}

      <div className="px content-narrow" style={{ paddingTop: showTop ? 4 : 0 }}>
        {step === "form" && (
          <>
            <div className="ibadge mt-2" style={{ background: ACCENT_SOFT, color: ACCENT, width: 56, height: 56, borderRadius: 18 }}>
              <Icon name="gift" size={26} stroke={1.7} />
            </div>

            <div className="row gap-2 mb-3 mt-3">
              {(
                [
                  { id: "send" as Tab, label: "Send a voucher" },
                  { id: "redeem" as Tab, label: "Redeem a code" },
                ]
              ).map((t) => (
                <div
                  key={t.id}
                  className={`chip tap ${tab === t.id ? "selected" : ""}`}
                  style={{ flex: 1, textAlign: "center" }}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </div>
              ))}
            </div>

            {tab === "send" ? (
              <>
                <h2 style={{ fontSize: 20, marginTop: 6 }}>Send a gift voucher</h2>
                <div className="muted mb-3">We debit your wallet and give you a code to share — they redeem it into their wallet.</div>

                <label className="field-label">Recipient&apos;s Phone Number</label>
                <input className="field" placeholder="077 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} />

                <label className="field-label mt-2">Amount</label>
                <input
                  className="field"
                  placeholder="$0.00"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                />

                <button
                  className="btn btn-primary btn-block mt-4"
                  disabled={!(amountNum > 0) || phone.trim().length < 3}
                  onClick={() => setStep("review")}
                >
                  Continue{amountNum > 0 ? ` · $${amountNum.toFixed(2)}` : ""}
                </button>
              </>
            ) : (
              <>
                <h2 style={{ fontSize: 20, marginTop: 6 }}>Redeem a gift code</h2>
                <div className="muted mb-3">Enter the code you were sent — the amount lands in your wallet (gift balance can&apos;t be withdrawn).</div>

                <label className="field-label">Gift Code</label>
                <input
                  className="field"
                  placeholder="GFT-123456"
                  autoCapitalize="characters"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />

                <button className="btn btn-primary btn-block mt-4" disabled={code.trim().length < 4} onClick={submitRedeem}>
                  Redeem
                </button>
              </>
            )}
          </>
        )}

        {step === "review" && (
          <>
            <h2 style={{ fontSize: 19, marginTop: 6 }}>Review voucher</h2>
            <div className="muted mb-3">Take a moment to check the details</div>
            <div className="card" style={{ overflow: "hidden" }}>
              <div className="card-pad" style={{ textAlign: "center", borderBottom: "1px dashed var(--border)", background: ACCENT }}>
                <div className="muted" style={{ color: "rgba(255,255,255,0.75)" }}>
                  You&apos;re gifting
                </div>
                <div style={{ fontSize: 34, fontWeight: 800, marginTop: 4, color: "#fff" }}>${amountNum.toFixed(2)}</div>
              </div>
              <div style={{ padding: "6px 18px" }}>
                <div className="row between" style={{ padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                  <span className="muted">Recipient</span>
                  <span style={{ fontWeight: 700, fontSize: 13.5 }}>{phone}</span>
                </div>
                <div className="row between" style={{ padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                  <span className="muted">Payment method</span>
                  <span style={{ fontWeight: 700, fontSize: 13.5 }}>TopMe Wallet</span>
                </div>
                <div className="row between" style={{ padding: "12px 0" }}>
                  <span className="muted">Wallet balance</span>
                  <span style={{ fontWeight: 700, fontSize: 13.5 }}>{walletBalance === null ? "…" : `$${walletBalance.toFixed(2)}`}</span>
                </div>
              </div>
            </div>

            {insufficient && (
              <div className="muted mt-2" style={{ color: "var(--error)" }}>
                Your wallet balance is too low for this voucher.{" "}
                <Link href="/wallet" style={{ color: "var(--error)", fontWeight: 700 }}>
                  Top up now
                </Link>
              </div>
            )}

            <button className="btn btn-primary btn-block mt-4" disabled={busy || insufficient} onClick={submitSend}>
              {busy ? "Creating…" : `Create $${amountNum.toFixed(2)} voucher`}
            </button>
          </>
        )}

        {step === "processing" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 520 }}>
            <div className="spinner-ring" />
            <div style={{ fontWeight: 700, marginTop: 24, fontSize: 15.5 }}>{tab === "send" ? "Creating voucher…" : "Redeeming…"}</div>
            <div className="muted mt-1">This only takes a moment</div>
          </div>
        )}

        {step === "success" && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", paddingTop: 70, textAlign: "center" }}>
            <div
              className="success-pop"
              style={{ width: 88, height: 88, borderRadius: "50%", background: ACCENT_SOFT, display: "flex", alignItems: "center", justifyContent: "center", color: ACCENT }}
            >
              <Icon name="check" size={42} stroke={3} />
            </div>
            {voucherCode ? (
              <>
                <h2 style={{ fontSize: 21, marginTop: 20 }}>Voucher created</h2>
                <div className="muted mt-1">Share this code with {phone} — they redeem it in the TopMe app.</div>
                <div
                  className="card card-pad mt-3"
                  style={{ fontSize: 26, fontWeight: 800, letterSpacing: 2, fontFamily: "monospace" }}
                >
                  {voucherCode}
                </div>
              </>
            ) : (
              <>
                <h2 style={{ fontSize: 21, marginTop: 20 }}>Gift redeemed</h2>
                <div className="muted mt-1">${Number(redeemedAmount ?? 0).toFixed(2)} added to your wallet.</div>
              </>
            )}
            <Link href="/wallet" className="btn btn-primary btn-block mt-4" style={{ textDecoration: "none" }}>
              Back to Wallet
            </Link>
            <Link href="/home" className="btn btn-ghost btn-block" style={{ textDecoration: "none" }}>
              Done
            </Link>
          </div>
        )}

        {step === "error" && (
          <div className="mt-4" style={{ display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 30, textAlign: "center" }}>
            <div style={{ width: 84, height: 84, borderRadius: 26, background: "var(--error-bg)", color: "var(--error)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="alert" size={38} stroke={1.6} />
            </div>
            <h2 style={{ fontSize: 18, marginTop: 18 }}>Something went wrong</h2>
            <div className="muted mt-1" style={{ maxWidth: 260 }}>
              {errorMsg || "Please try again."}
            </div>
            <button className="btn btn-primary btn-block mt-4" onClick={() => setStep("form")}>
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
