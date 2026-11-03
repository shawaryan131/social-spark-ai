CREATE TABLE public.team_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  email text not null,
  role text not null default 'member',
  status text not null default 'pending',
  member_user_id uuid,
  created_at timestamptz not null default now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_members TO authenticated;
GRANT ALL ON public.team_members TO service_role;

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY team_members_owner_all
  ON public.team_members FOR ALL TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY team_members_invitee_read
  ON public.team_members FOR SELECT TO authenticated
  USING (lower(email) = auth.jwt() ->> 'email');

CREATE POLICY team_members_invitee_accept
  ON public.team_members FOR UPDATE TO authenticated
  USING (lower(email) = auth.jwt() ->> 'email' AND status = 'pending')
  WITH CHECK (lower(email) = auth.jwt() ->> 'email' AND status = 'pending');

CREATE INDEX team_members_owner_idx ON public.team_members (owner_id);