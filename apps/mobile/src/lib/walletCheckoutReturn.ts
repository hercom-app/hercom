type WalletCheckoutReturnHandler = () => void;

let handler: WalletCheckoutReturnHandler | null = null;

export function setWalletCheckoutReturnHandler(
  next: WalletCheckoutReturnHandler | null,
): void {
  handler = next;
}

export function notifyWalletCheckoutReturn(): void {
  handler?.();
}

export function isWalletCheckoutReturnUrl(url: string | null): boolean {
  if (url === null || url.trim() === "") {
    return false;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "choferes:" && parsed.hostname === "checkout") {
      return parsed.pathname === "/wallet" || parsed.pathname.startsWith("/wallet");
    }
  } catch {
    return url.includes("choferes://checkout/wallet") || url.includes("checkout/wallet");
  }
  return false;
}