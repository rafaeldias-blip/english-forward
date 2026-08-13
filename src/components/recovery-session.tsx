"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useEffect, useRef } from "react";

type RecoverySessionProps = {
  publishableKey: string;
  url: string;
};

export function RecoverySession({ publishableKey, url }: RecoverySessionProps) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function completeRecovery() {
      const params = new URLSearchParams(window.location.hash.slice(1));
      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");
      const type = params.get("type");

      if (!accessToken || !refreshToken || type !== "recovery") {
        window.location.replace("/sign-in?error=confirmation");
        return;
      }

      // Remove credentials from the visible URL before making any request.
      window.history.replaceState({}, document.title, window.location.pathname);
      const supabase = createBrowserClient(url, publishableKey, {
        isSingleton: false
      });
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken
      });

      window.location.replace(error
        ? "/sign-in?error=reset-session"
        : "/reset-password");
    }

    void completeRecovery();
  }, [publishableKey, url]);

  return (
    <main className="loading-screen" aria-live="polite">
      <strong>Validando seu link protegido…</strong>
      <p>Você seguirá para a criação da nova senha em instantes.</p>
    </main>
  );
}
