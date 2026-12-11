/** Bindings/segredos do Cloudflare Pages (nunca lidos de arquivos dentro de functions/). */
export interface Env {
  DATABASE_URL?: string;
  ADMIN_AUTH_SECRET?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  ENVIRONMENT?: string;
}
