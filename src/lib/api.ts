import type {
  CatalogResponse,
  CreateProductInput,
  Product,
  StoreSettings,
  UpdateProductInput,
  UpdateSettingsInput,
  UploadSignatureResponse,
} from "../../shared/contracts";

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "same-origin",
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => null)) as {
    error?: { code?: string; message?: string };
  } | null;
  if (!res.ok) {
    const code = data?.error?.code ?? "REQUEST_FAILED";
    const message = data?.error?.message ?? "Não foi possível completar a solicitação.";
    throw new ApiError(res.status, code, message);
  }

  return data as T;
}

export const fetchCatalog = () => apiFetch<CatalogResponse>("/api/catalog");

export const fetchAdminMe = () =>
  apiFetch<{ admin: { email: string } }>("/api/admin/me");

export const adminLogin = (email: string, password: string) =>
  apiFetch<{ admin: { email: string } }>("/api/admin/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const adminLogout = () =>
  apiFetch<{ ok: boolean }>("/api/admin/logout", { method: "POST" });

export const fetchAdminProducts = () =>
  apiFetch<{ products: Product[] }>("/api/admin/products");

export const createAdminProduct = (input: CreateProductInput) =>
  apiFetch<{ product: Product }>("/api/admin/products", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateAdminProduct = (id: string, input: UpdateProductInput) =>
  apiFetch<{ product: Product }>(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });

export const patchProductAvailability = (id: string, isAvailable: boolean) =>
  apiFetch<{ product: Product }>(
    `/api/admin/products/${encodeURIComponent(id)}/availability`,
    {
      method: "PATCH",
      body: JSON.stringify({ is_available: isAvailable }),
    },
  );

export const deleteAdminProduct = (id: string) =>
  apiFetch<{ deleted: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

export const requestUploadSignature = () =>
  apiFetch<UploadSignatureResponse>("/api/admin/upload-signature", {
    method: "POST",
  });

export const updateStoreSettings = (input: UpdateSettingsInput) =>
  apiFetch<{ settings: StoreSettings }>("/api/admin/settings", {
    method: "PUT",
    body: JSON.stringify(input),
  });
