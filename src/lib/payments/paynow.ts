import crypto from "crypto";

const PAYNOW_INITIATE_URL = "https://www.paynow.co.zw/interface/initiatetransaction";

function hash(fields: Record<string, string>, integrationKey: string) {
  const values = Object.values(fields).join("") + integrationKey;
  return crypto.createHash("sha512").update(values, "utf8").digest("hex").toUpperCase();
}

function parseKeyValues(body: string) {
  const out: Record<string, string> = {};
  for (const pair of body.split("&")) {
    const [k, v] = pair.split("=");
    if (k) out[decodeURIComponent(k)] = decodeURIComponent(v ?? "").replace(/\+/g, " ");
  }
  return out;
}

export interface PaynowInitiateResult {
  ok: boolean;
  browserUrl?: string;
  pollUrl?: string;
  error?: string;
}

export async function initiatePaynowPayment(opts: {
  reference: string;
  amount: number;
  authEmail: string;
  additionalInfo?: string;
  returnUrl?: string;
}): Promise<PaynowInitiateResult> {
  const id = process.env.PAYNOW_INTEGRATION_ID;
  const key = process.env.PAYNOW_INTEGRATION_KEY;
  const resultUrl = process.env.PAYNOW_RESULT_URL;
  const returnUrl = opts.returnUrl || process.env.PAYNOW_RETURN_URL;
  if (!id || !key || !resultUrl || !returnUrl) {
    return { ok: false, error: "Paynow is not configured — set PAYNOW_INTEGRATION_ID/KEY and result/return URLs." };
  }

  const fields: Record<string, string> = {
    id,
    reference: opts.reference,
    amount: opts.amount.toFixed(2),
    additionalinfo: opts.additionalInfo || "TopMe wallet top up",
    returnurl: returnUrl,
    resulturl: resultUrl,
    authemail: opts.authEmail,
    status: "Message",
  };
  const body = new URLSearchParams({ ...fields, hash: hash(fields, key) });

  let parsed: Record<string, string>;
  try {
    const res = await fetch(PAYNOW_INITIATE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    parsed = parseKeyValues(await res.text());
  } catch (e) {
    return { ok: false, error: `Could not reach Paynow — ${e instanceof Error ? e.message : "network error"}` };
  }

  if (parsed.status?.toLowerCase() !== "ok") {
    return { ok: false, error: parsed.error || "Paynow rejected the request." };
  }
  return { ok: true, browserUrl: parsed.browserurl, pollUrl: parsed.pollurl };
}

/** Verifies the hash Paynow sends on the result_url callback. */
export function verifyPaynowCallback(fields: Record<string, string>): boolean {
  const key = process.env.PAYNOW_INTEGRATION_KEY;
  if (!key) return false;
  const { hash: receivedHash, ...rest } = fields;
  return hash(rest, key) === receivedHash;
}

export interface PaynowPollResult {
  ok: boolean;
  status?: string;
  fields?: Record<string, string>;
  error?: string;
}

// Paynow's result_url webhook is not reliable — it can arrive late or never
// arrive at all (confirmed against a real transaction that stayed "pending"
// forever). The pollUrl returned by initiatetransaction lets us ask Paynow
// directly instead of only waiting on their callback — this is what powers
// the manual "Check Payment" button.
export async function checkPaynowStatus(pollUrl: string): Promise<PaynowPollResult> {
  // pollUrl comes from Paynow's initiate response and is stored in the DB —
  // never fetch an arbitrary URL (SSRF). Restrict to Paynow's own hosts.
  let url: URL;
  try {
    url = new URL(pollUrl);
  } catch {
    return { ok: false, error: "Invalid Paynow poll URL." };
  }
  if (url.protocol !== "https:" || !(url.hostname === "paynow.co.zw" || url.hostname.endsWith(".paynow.co.zw"))) {
    return { ok: false, error: "Refusing to poll a non-Paynow URL." };
  }
  try {
    const res = await fetch(url, { method: "POST", signal: AbortSignal.timeout(10000) });
    if (!res.ok) return { ok: false, error: `Paynow returned HTTP ${res.status}.` };
    const fields = parseKeyValues(await res.text());
    if (!fields.status) return { ok: false, error: "Paynow did not return a status." };
    return { ok: true, status: fields.status.toLowerCase(), fields };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not reach Paynow." };
  }
}
