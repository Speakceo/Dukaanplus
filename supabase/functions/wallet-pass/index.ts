import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import * as forge from "npm:node-forge@1.3.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const MINTO_NAVY = "rgb(20, 43, 70)";
const MINTO_MINT = "rgb(101, 214, 176)";

// Brand icon PNG (128x128, mint with navy M mark) — embedded so every pass ships with a logo
const ICON_PNG_B64 =
  "iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAIAAABMXPacAAABsUlEQVR42u3c0W3CMBCAYYboFuzRTbof0zAP70WCxPad7csn/W8N0eU+VVGh5Pb3fGhiNysAAEAAAAgAAAEAIAAABACAAAAQAAACAEAAAAgAAAEAIAAABACAAAAQAABaFuDn/vte3Jmjz18E4P1KGq62GaB5nssBfL7gNoC4eWoCfLjm0JcA+H7low4GcGhBPb80A09eB+DfxRzZ0fGX5Jy5FEDDpjqPGXtDqgBwdl89Bwy8u5QCOLW15p/2zFAf4Pju+pv1N/YqAHMNxg5cDSDaIGLgagBxBnEDVwOIMIgeuBrAQIbMgbcBSDNInrYgQI/BlGkLArQZTJy2IMBZg+nTFgTofJsBwLqbChq1JkDEOzYAAAAAAGACwPB75lJzAgAAAAAAAAAAAAAAAED+d8TKAOz6JT0AAAAAAHBdgPxPEDf6NBgAAAAAAACIfyDI1gAVHlcDAAAAAACuC5C5shX+zQsAAAAAAABYCWDsk6hyAHLWAgAAAAAAAMwzWBMgbSeenj45AAAACAAAAQAgAAAEAIAAABAAAAIAQAAACAAAAQAgAAAEAIAAABAAAAKwfy9IHeTZBUtjMAAAAABJRU5ErkJggg==";

interface PassDataRow {
  merchant_name: string;
  tagline: string | null;
  brand_color: string | null;
  balance: number | null;
  tier: string | null;
}

async function loadPassData(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  merchantId: string
): Promise<PassDataRow | null> {
  const { data } = await supabase
    .from("customer_merchants")
    .select("merchants(name, tagline, brand_color), wallets(balance)")
    .eq("user_id", userId)
    .eq("merchant_id", merchantId)
    .maybeSingle();
  if (!data) return null;
  const m = (data as { merchants?: { name: string; tagline: string | null; brand_color: string | null } }).merchants;
  const w = (data as { wallets?: { balance: number | null } | null }).wallets;
  if (!m) return null;
  return {
    merchant_name: m.name,
    tagline: m.tagline,
    brand_color: m.brand_color,
    balance: w?.balance ?? 0,
    tier: "Gold",
  };
}

interface ValidationIssue {
  field: string;
  message: string;
}

/** Mirrors pass-builder's PassValidator: the checks Apple Wallet runs before installing. */
function validatePassJson(pass: Record<string, unknown>): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (pass.formatVersion !== 1) issues.push({ field: "formatVersion", message: "must be 1" });
  if (!pass.passTypeIdentifier) issues.push({ field: "passTypeIdentifier", message: "required" });
  if (!pass.teamIdentifier) issues.push({ field: "teamIdentifier", message: "required" });
  if (!pass.serialNumber) issues.push({ field: "serialNumber", message: "required" });
  if (!pass.description) issues.push({ field: "description", message: "required" });
  if (!pass.organizationName) issues.push({ field: "organizationName", message: "required" });
  const styles = ["storeCard", "coupon", "eventTicket", "boardingPass", "generic"];
  if (!styles.some((s) => pass[s])) issues.push({ field: "style", message: "one of storeCard/coupon/... required" });
  const sc = pass.storeCard as { primaryFields?: unknown[] } | undefined;
  if (sc && (!sc.primaryFields || sc.primaryFields.length === 0)) {
    issues.push({ field: "storeCard.primaryFields", message: "at least one primary field" });
  }
  return issues;
}

function buildPassJson(d: PassDataRow, serial: string): string {
  const pass = {
    formatVersion: 1,
    passTypeIdentifier: Deno.env.get("APPLE_PASS_TYPE_ID") || "pass.com.minto.demo",
    teamIdentifier: Deno.env.get("APPLE_TEAM_ID") || "",
    serialNumber: serial,
    description: `${d.merchant_name} loyalty card`,
    organizationName: d.merchant_name,
    logoText: d.merchant_name,
    foregroundColor: MINTO_NAVY,
    backgroundColor: MINTO_MINT,
    labelColor: MINTO_NAVY,
    barcodes: [
      {
        format: "PKBarcodeFormatQR",
        message: `minto-pass:${serial}`,
        messageEncoding: "iso-8859-1",
      },
    ],
    storeCard: {
      headerFields: [{ key: "points", label: "POINTS", value: String(d.balance ?? 0) }],
      primaryFields: [{ key: "balance", label: "Points balance", value: String(d.balance ?? 0) }],
      secondaryFields: [{ key: "tier", label: "Tier", value: d.tier || "Member" }],
      auxiliaryFields: [{ key: "merchant", label: "Merchant", value: d.merchant_name }],
      backFields: [
        { key: "about", label: "About", value: `${d.merchant_name} loyalty card, powered by MINTO.` },
        { key: "tagline", label: "Tagline", value: d.tagline || "" },
      ],
    },
  };
  return JSON.stringify(pass);
}

// ---------- ZIP (store method) ----------
function crc32(buf: Uint8Array): number {
  let c: number;
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStore(files: Record<string, Uint8Array>): Uint8Array {
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const enc = new TextEncoder();

  for (const [name, data] of Object.entries(files)) {
    const nameBytes = enc.encode(name);
    const crc = crc32(data);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x548c, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    chunks.push(local, data);

    const cen = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x548c, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cen.set(nameBytes, 46);
    central.push(cen);
    offset += local.length + data.length;
  }

  const centralSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const total = chunks.reduce((s, c) => s + c.length, 0) + centralSize + 22;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) { out.set(c, pos); pos += c.length; }
  for (const c of central) { out.set(c, pos); pos += c.length; }
  out.set(end, pos);
  return out;
}

// ---------- CMS / PKCS#7 detached signature (the part Apple checks) ----------
function toPemObject(env: string, name: string): forge.pki.Certificate | null {
  const raw = Deno.env.get(env) || "";
  if (!raw) return null;
  const pem = raw.includes("-----BEGIN")
    ? raw.replace(/\\n/g, "\n")
    : `-----BEGIN CERTIFICATE-----\n${raw.replace(/(.{64})/g, "$1\n")}\n-----END CERTIFICATE-----\n`;
  try {
    return forge.pki.certificateFromPem(pem);
  } catch {
    throw new Error(`${name} is not a valid PEM certificate`);
  }
}

function pKeyFromPem(raw: string, password: string): forge.pki.PrivateKey {
  const pem = raw.includes("-----BEGIN")
    ? raw.replace(/\\n/g, "\n")
    : `-----BEGIN PRIVATE KEY-----\n${raw.replace(/(.{64})/g, "$1\n")}\n-----END PRIVATE KEY-----\n`;
  try {
    return forge.pki.privateKeyFromPem(pem);
  } catch {
    // Possibly a PKCS#12 bundle or encrypted key — attempt decryption
    const der = forge.util.decode64(raw.replace(/-----[^-]+-----/g, "").replace(/\s+/g, ""));
    if (password) {
      const p12 = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(der), password);
      const bags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag });
      const keyBag = bags[forge.pki.oids.pkcs8ShroudedKeyBag]?.[0];
      if (keyBag?.key) return keyBag.key as forge.pki.PrivateKey;
    }
    throw new Error("Private key could not be parsed (expected PEM or PKCS#12 with password)");
  }
}

/**
 * Builds the CMS SignedData structure Apple Wallet requires for the
 * `signature` file: detached (content not embedded), SHA-1 digests,
 * signed with the Pass Type ID certificate + WWDR intermediate chain.
 * Same output contract as `buildpass sign` from apple/pass-builder.
 */
function signManifest(
  manifestJson: string,
  signerCert: forge.pki.Certificate,
  signerKey: forge.pki.PrivateKey,
  wwdrCert: forge.pki.Certificate | null
): Uint8Array {
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(manifestJson, "utf8");
  p7.addCertificate(signerCert);
  if (wwdrCert) p7.addCertificate(wwdrCert);
  p7.addSigner({
    key: signerKey,
    certificate: signerCert,
    digestAlgorithm: forge.pki.oids.sha1,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.signingTime, value: new Date() },
      { type: forge.pki.oids.messageDigest }, // forge fills the digest at sign time
    ],
  });
  (p7 as { sign: (o?: { detached?: boolean }) => void }).sign({ detached: true });
  const der = forge.asn1.toDer((p7 as unknown as { toAsn1: () => forge.asn1.Asn1 }).toAsn1());
  return new Uint8Array(der);
}

async function sha1Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function makePkpass(d: PassDataRow, serial: string): Promise<{ bytes: Uint8Array; issues: ValidationIssue[] }> {
  const passJson = buildPassJson(d, serial);
  const enc = new TextEncoder();
  const passBytes = enc.encode(passJson);

  const cert = toPemObject("APPLE_PASS_CERT_PEM", "Pass Type ID certificate");
  const keyPem = Deno.env.get("APPLE_PASS_KEY_PEM") || "";
  const keyPass = Deno.env.get("APPLE_PASS_CERT_PASSWORD") || "";
  const wwdr = toPemObject("APPLE_WWDR_PEM", "WWDR certificate");

  const files: Record<string, Uint8Array> = {
    "pass.json": passBytes,
    "icon.png": b64ToBytes(ICON_PNG_B64),
  };

  const manifest: Record<string, string> = {
    "pass.json": await sha1Hex(passBytes),
    "icon.png": await sha1Hex(files["icon.png"]),
  };
  files["manifest.json"] = enc.encode(JSON.stringify(manifest));

  let issues: ValidationIssue[] = [];
  try {
    const parsed = JSON.parse(passJson) as Record<string, unknown>;
    issues = validatePassJson(parsed);
  } catch {
    issues = [{ field: "pass.json", message: "not valid JSON" }];
  }

  if (cert && keyPem) {
    try {
      const key = pKeyFromPem(keyPem, keyPass);
      const sig = signManifest(JSON.stringify(manifest), cert, key, wwdr);
      files["signature"] = sig;
    } catch (e) {
      issues.push({ field: "signature", message: e instanceof Error ? e.message : "signing failed" });
      files["signature"] = new Uint8Array(0);
    }
  } else {
    files["signature"] = new Uint8Array(0);
  }

  return { bytes: zipStore(files), issues };
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// ---------- Google Wallet ----------
function googleJwtPayload(d: PassDataRow, serial: string, issuerId: string): {
  loyaltyObjects: Array<Record<string, unknown>>;
} {
  const cls = `${issuerId}_minto_loyalty_${(d.brand_color || "65D6B0").replace("#", "")}`;
  const obj = `${issuerId}_obj_${serial}`;
  return {
    loyaltyObjects: [
      {
        id: obj,
        classId: cls,
        state: "ACTIVE",
        accountId: serial,
        accountIdName: "MINTO member",
        loyaltyPoints: { label: "Points", balance: { string: String(d.balance ?? 0) } },
        barcode: { type: "QR_CODE", value: `minto-pass:${serial}` },
      },
    ],
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }
  try {
    const url = new URL(req.url);
    const platform = url.searchParams.get("platform");
    const merchantId = url.searchParams.get("merchant_id");
    if (!platform || !merchantId) {
      return new Response(JSON.stringify({ error: "Missing platform or merchant_id" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (platform !== "apple" && platform !== "google") {
      return new Response(JSON.stringify({ error: "Unknown platform" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user } } = await supabase.auth.getUser(token);
      if (user) userId = user.id;
    }
    if (!userId) {
      return new Response(JSON.stringify({ error: "Not signed in" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await loadPassData(supabase, userId, merchantId);
    if (!data) {
      return new Response(JSON.stringify({ error: "Not a member of this merchant" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Reuse one serial per user+merchant so Apple pass updates stay stable
    let serial: string | undefined;
    {
      const { data: existing } = await supabase
        .from("wallet_passes")
        .select("serial")
        .eq("user_id", userId)
        .eq("merchant_id", merchantId)
        .limit(1);
      serial = existing?.[0]?.serial;
    }
    if (!serial) {
      serial = "mp_" + crypto.randomUUID().replace(/-/g, "");
      const { error } = await supabase.from("wallet_passes").insert({
        user_id: userId,
        merchant_id: merchantId,
        platform,
        pass_type: "loyalty",
        serial,
      });
      if (error) {
        return new Response(JSON.stringify({ error: "Could not record the pass" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    if (platform === "apple") {
      const { bytes, issues } = await makePkpass(data, serial);
      if (issues.length > 0) {
        console.error("pass validation issues:", issues);
      }
      return new Response(bytes, {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/vnd.apple.pkpass",
          "Content-Disposition": `attachment; filename="${data.merchant_name.replace(/\s+/g, "")}.pkpass"`,
        },
      });
    }

    // google
    const issuerId = Deno.env.get("GOOGLE_WALLET_ISSUER_ID") || "";
    const serviceEmail = Deno.env.get("GOOGLE_WALLET_SERVICE_EMAIL") || "";
    const serviceKey = Deno.env.get("GOOGLE_WALLET_PRIVATE_KEY") || "";
    if (issuerId && serviceEmail && serviceKey) {
      const claims = googleJwtPayload(data, serial, issuerId);
      const now = Math.floor(Date.now() / 1000);
      const b64u = (obj: unknown) =>
        btoa(JSON.stringify(obj)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
      const unsigned = `${b64u({ alg: "RS256", typ: "JWT" })}.${b64u({
        iss: serviceEmail,
        aud: "google",
        typ: "savetowallet",
        iat: now,
        exp: now + 3600,
        ...claims,
      })}`;
      const keyData = await crypto.subtle.importKey(
        "pkcs8",
        strToBytes(atob(serviceKey.replace(/-----[^-]+-----/g, "").replace(/\s+/g, ""))),
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["sign"]
      );
      const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", keyData, strToBytes(unsigned));
      const jwt = `${unsigned}.${b64u(new Uint8Array(sig))}`;
      return new Response(
        JSON.stringify({ url: `https://pay.google.com/gp/v/save/${jwt}` }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Google without issuer credentials: a signed save link is not possible,
    // so report unsupported and let the client use the home-screen fallback.
    return new Response(
      JSON.stringify({ supported: false }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (_err) {
    console.error("wallet-pass failed", _err);
    return new Response(JSON.stringify({ error: "Pass generation failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function strToBytes(s: string): Uint8Array {
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}
