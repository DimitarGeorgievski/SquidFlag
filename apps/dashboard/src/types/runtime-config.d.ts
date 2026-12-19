export {};

declare global {
  interface Window {
    __SQUIDFLAG_CONFIG__?: {
      apiUrl: string;
    };
  }
}
