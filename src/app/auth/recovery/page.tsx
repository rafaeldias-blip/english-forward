import { RecoverySession } from "@/components/recovery-session";
import { getSupabaseAuthConfig } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default function RecoveryPage() {
  const { publishableKey, url } = getSupabaseAuthConfig();
  return <RecoverySession publishableKey={publishableKey} url={url} />;
}
