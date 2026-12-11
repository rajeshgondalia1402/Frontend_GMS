/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_API_PROXY_TARGET?: string
  /** Public site, for links in WhatsApp messages; defaults to https://garagepilot.co.in. */
  readonly VITE_PUBLIC_SITE_URL?: string
  readonly VITE_CONTACT_ENQUIRY_PATH?: string
  /** Meta Pixel / dataset id. Unset = no pixel is loaded (see src/lib/metaPixel.ts). */
  readonly VITE_META_PIXEL_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
