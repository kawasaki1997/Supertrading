import crypto from "crypto";
import { MOMO_CONFIG } from "./momo-config";

export function generateMoMoSignature(data: Record<string, string>): string {
  const rawSignature = Object.keys(data)
    .sort()
    .map((key) => `${key}=${data[key]}`)
    .join("&");

  return crypto
    .createHmac("sha256", MOMO_CONFIG.SECRET_KEY)
    .update(rawSignature)
    .digest("hex");
}

export interface MoMoPaymentRequest {
  orderId: string;
  amount: number;
  orderInfo: string;
  requestId: string;
}

export async function createMoMoPayment(req: MoMoPaymentRequest) {
  const {
    PARTNER_CODE,
    ACCESS_KEY,
    ENDPOINT,
    REDIRECT_URL,
    IPN_URL,
    REQUEST_TYPE,
  } = MOMO_CONFIG;

  const signatureData = {
    accessKey: ACCESS_KEY,
    amount: req.amount.toString(),
    extraData: "",
    ipnUrl: IPN_URL,
    orderId: req.orderId,
    orderInfo: req.orderInfo,
    partnerCode: PARTNER_CODE,
    redirectUrl: REDIRECT_URL,
    requestId: req.requestId,
    requestType: REQUEST_TYPE,
  };

  const signature = generateMoMoSignature(signatureData);

  const requestBody = {
    ...signatureData,
    signature,
    lang: "vi",
  };

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    throw new Error(`MoMo API error: ${response.status}`);
  }

  return await response.json();
}

/**
 * Xác thực chữ ký IPN của MoMo (API v2). Chuỗi ký gồm đúng các trường MoMo quy định,
 * theo thứ tự a→z, kèm accessKey của mình (không nằm trong body).
 * Chưa cấu hình SECRET_KEY → luôn từ chối (nếu không, kẻ xấu ký bằng khóa rỗng là qua).
 */
export function verifyMoMoSignature(data: Record<string, unknown>): boolean {
  const { SECRET_KEY, ACCESS_KEY } = MOMO_CONFIG;
  if (!SECRET_KEY || !ACCESS_KEY) return false;

  const s = (k: string) => (data[k] === undefined || data[k] === null ? "" : String(data[k]));
  const raw =
    `accessKey=${ACCESS_KEY}&amount=${s("amount")}&extraData=${s("extraData")}` +
    `&message=${s("message")}&orderId=${s("orderId")}&orderInfo=${s("orderInfo")}` +
    `&orderType=${s("orderType")}&partnerCode=${s("partnerCode")}&payType=${s("payType")}` +
    `&requestId=${s("requestId")}&responseTime=${s("responseTime")}&resultCode=${s("resultCode")}` +
    `&transId=${s("transId")}`;

  const expected = crypto.createHmac("sha256", SECRET_KEY).update(raw).digest("hex");
  const given = Buffer.from(s("signature"));
  const want = Buffer.from(expected);
  return given.length === want.length && crypto.timingSafeEqual(given, want);
}
