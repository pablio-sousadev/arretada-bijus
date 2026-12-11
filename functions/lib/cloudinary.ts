import type { UploadSignatureResponse } from "../../shared/contracts";
import type { Env } from "./env";

export const CLOUDINARY_FOLDER = "arretada-bijus";
export const DEV_FALLBACK_URL = "/seed/placeholder-product.jpg";

/** Produção sem credenciais Cloudinary: a rota responde 503. */
export class UploadNotConfiguredError extends Error {
  constructor() {
    super("Upload de imagens não configurado (Cloudinary)");
    this.name = "UploadNotConfiguredError";
  }
}

/** SHA-1 hex de `folder=<f>&timestamp=<t><apiSecret>` (parâmetros em ordem alfabética). */
export async function signCloudinaryUpload(
  params: { timestamp: number; folder: string },
  apiSecret: string,
): Promise<string> {
  const toSign = `folder=${params.folder}&timestamp=${params.timestamp}${apiSecret}`;
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(toSign));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function buildUploadSignatureResponse(
  env: Env,
  timestamp: number = Math.floor(Date.now() / 1000),
): Promise<UploadSignatureResponse> {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = env;
  if (cloud && key && secret) {
    return {
      mode: "cloudinary",
      cloud_name: cloud,
      api_key: key,
      timestamp,
      folder: CLOUDINARY_FOLDER,
      signature: await signCloudinaryUpload({ timestamp, folder: CLOUDINARY_FOLDER }, secret),
    };
  }
  if (env.ENVIRONMENT === "development") return { mode: "dev_stub", fallback_url: DEV_FALLBACK_URL };
  throw new UploadNotConfiguredError();
}
