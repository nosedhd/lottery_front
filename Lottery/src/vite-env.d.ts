/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LOTTERY_ADDRESS?: string;
  readonly VITE_CHAIN_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
