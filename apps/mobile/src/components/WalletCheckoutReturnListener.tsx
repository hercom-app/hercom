import { useEffect } from "react";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import {
  isWalletCheckoutReturnUrl,
  notifyWalletCheckoutReturn,
} from "../lib/walletCheckoutReturn";

/** Cierra Checkout Pro y avisa a la pantalla de recarga (choferes://checkout/wallet). */
export function WalletCheckoutReturnListener() {
  useEffect(() => {
    function handleUrl(url: string | null) {
      if (!isWalletCheckoutReturnUrl(url)) {
        return;
      }
      void WebBrowser.dismissBrowser();
      notifyWalletCheckoutReturn();
    }

    void Linking.getInitialURL().then(handleUrl);
    const subscription = Linking.addEventListener("url", (event) => {
      handleUrl(event.url);
    });
    return () => subscription.remove();
  }, []);

  return null;
}