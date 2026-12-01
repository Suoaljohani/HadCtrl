import Landing from "@/components/landing/Landing";
import { serverSupabase } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";

export default async function Home() {
  let signedIn = false;
  if (supabaseConfigured) {
    const { data } = await (await serverSupabase()).auth.getUser();
    signedIn = !!data.user;
  }
  return <Landing signedIn={signedIn} />;
}
