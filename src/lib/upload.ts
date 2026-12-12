import type { UploadSignatureResponse } from "../../shared/contracts";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/** Converte "15,90", "R$ 30", "1.250,50" ou "5.5" para centavos inteiros. */
export function parsePriceInputToCents(raw: string): number | null {
  const cleaned = raw.replace(/R\$/gi, "").replace(/\s+/g, "").trim();
  if (!cleaned || cleaned.startsWith("-")) return null;

  let normalized = cleaned;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (cleaned.includes(",")) {
    normalized = cleaned.replace(",", ".");
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;

  return Math.round(value * 100);
}

export function centsToPriceInput(cents: number): string {
  const abs = Math.max(0, Math.round(cents));
  const reais = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, "0");
  return `${reais},${rest}`;
}

export async function uploadProductImage(
  file: File,
  requestSignature: () => Promise<UploadSignatureResponse>,
  fetchImpl: typeof fetch = fetch,
): Promise<{ imageUrl: string; imagePublicId: string | null }> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Escolha um arquivo de imagem válido (JPG, PNG ou WebP).");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("A imagem deve ter no máximo 8 MB.");
  }

  const sig = await requestSignature();
  if (sig.mode === "dev_stub") {
    return { imageUrl: sig.fallback_url, imagePublicId: null };
  }

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", sig.api_key);
  form.append("timestamp", String(sig.timestamp));
  form.append("folder", sig.folder);
  form.append("signature", sig.signature);

  const response = await fetchImpl(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(sig.cloud_name)}/image/upload`,
    { method: "POST", body: form },
  );

  const payload = (await response.json().catch(() => null)) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok || !payload?.secure_url) {
    throw new Error(
      payload?.error?.message ?? "Não foi possível enviar a foto para o Cloudinary.",
    );
  }

  return {
    imageUrl: payload.secure_url,
    imagePublicId: payload.public_id ?? null,
  };
}
