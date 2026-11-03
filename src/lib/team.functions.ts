import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * When a user signs in, flip any pending team invitations addressed to their
 * email to "active". Runs as the signed-in user, so the invitee UPDATE policy
 * on team_members governs the write.
 */
export const claimTeamInvites = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: auth } = await supabase.auth.getUser();
    const email = auth.user?.email?.toLowerCase();
    if (!email) return { claimed: 0 };

    const { data, error } = await supabase
      .from("team_members")
      .update({ status: "active", member_user_id: userId })
      .eq("email", email)
      .eq("status", "pending")
      .select("id");
    if (error) return { claimed: 0 };
    return { claimed: data?.length ?? 0 };
  });
