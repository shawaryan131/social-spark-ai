import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AdminUser = {
  id: string;
  email: string;
  display_name: string | null;
  ai_credits: number;
  posts: number;
  ai_generations: number;
  created_at: string;
  role: string | null;
};

export type AdminStats = {
  users: number;
  posts: number;
  ai_generations: number;
  media: number;
};

/**
 * Admin-only workspace overview. The caller's admin role is verified through
 * the authenticated client (has_role) before the privileged client is loaded;
 * non-admins only ever receive the authorized:false marker.
 */
export const getAdminOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: isAdmin, error: roleErr } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });
    if (roleErr || !isAdmin) {
      return { authorized: false as const, stats: null, users: null };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [profilesRes, postsRes, genRes, mediaRes, rolesRes, usersRes] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id,display_name,ai_credits,created_at")
        .order("created_at", { ascending: true })
        .limit(200),
      supabaseAdmin.from("posts").select("user_id"),
      supabaseAdmin.from("ai_generations").select("user_id"),
      supabaseAdmin.from("media_assets").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("user_roles").select("user_id,role"),
      supabaseAdmin.auth.admin.listUsers({ perPage: 500 }),
    ]);

    const profiles = (profilesRes.data ?? []) as Array<{
      id: string;
      display_name: string | null;
      ai_credits: number;
      created_at: string;
    }>;
    const emailById = new Map<string, string>();
    for (const u of (usersRes.data?.users ?? []) as Array<{ id: string; email?: string }>) {
      if (u.email) emailById.set(u.id, u.email);
    }
    const roleByUser = new Map<string, string>();
    for (const r of rolesRes.data ?? []) roleByUser.set(r.user_id, r.role);

    const postsByUser = new Map<string, number>();
    for (const p of (postsRes.data ?? []) as Array<{ user_id: string }>) {
      postsByUser.set(p.user_id, (postsByUser.get(p.user_id) ?? 0) + 1);
    }
    const genByUser = new Map<string, number>();
    for (const g of (genRes.data ?? []) as Array<{ user_id: string }>) {
      genByUser.set(g.user_id, (genByUser.get(g.user_id) ?? 0) + 1);
    }

    const users: AdminUser[] = profiles.map((p) => ({
      id: p.id,
      email: emailById.get(p.id) ?? "unknown",
      display_name: p.display_name,
      ai_credits: p.ai_credits,
      posts: postsByUser.get(p.id) ?? 0,
      ai_generations: genByUser.get(p.id) ?? 0,
      created_at: p.created_at,
      role: roleByUser.get(p.id) ?? null,
    }));

    const stats: AdminStats = {
      users: users.length,
      posts: (postsRes.data ?? []).length,
      ai_generations: (genRes.data ?? []).length,
      media: mediaRes.count ?? 0,
    };

    return { authorized: true as const, stats, users };
  });
