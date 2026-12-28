-- Dev Handbook — Supabase Cloud Schema, Indexes, Triggers & Row Level Security
-- Target Project: cthgprljdcxflvwwkpij
-- Strictly follows Supabase & PostgreSQL security best practices:
--   * RLS enabled on every public table
--   * Uses `TO authenticated` / `TO anon` (never deprecated `auth.role()`)
--   * Wraps `auth.uid()` in `(SELECT auth.uid())` for query-plan caching
--   * Every UPDATE policy enforces both USING and WITH CHECK
--   * Helper SECURITY DEFINER functions live in unexposed `private` schema with empty search_path

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

-- ── Helper Functions (unexposed private schema) ──────────────────────────────

CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ── 1. Profiles ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE CHECK (username IS NULL OR username ~ '^[a-z0-9][a-z0-9_-]{2,29}$'),
  display_name text NOT NULL DEFAULT 'Learner' CHECK (char_length(display_name) BETWEEN 1 AND 80),
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 300),
  avatar_url text CHECK (avatar_url IS NULL OR avatar_url ~ '^https://'),
  role text NOT NULL DEFAULT 'learner' CHECK (role IN ('learner', 'moderator', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role IN ('admin', 'moderator')
  )
  OR COALESCE(((SELECT auth.jwt()) -> 'app_metadata' ->> 'role') IN ('admin', 'moderator'), false);
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

CREATE OR REPLACE FUNCTION private.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT private.is_admin() THEN
    RAISE EXCEPTION 'Only administrators may change account roles.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_no_role_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_no_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.prevent_role_escalation();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id OR private.is_admin());

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id AND role = 'learner');

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- ── 2. User Learning State ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_learning_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  completed_ids text[] NOT NULL DEFAULT '{}',
  search_history text[] NOT NULL DEFAULT '{}',
  last_synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_learning_state_updated_at ON public.user_learning_state;
CREATE TRIGGER trg_learning_state_updated_at
  BEFORE UPDATE ON public.user_learning_state
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.user_learning_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own learning state" ON public.user_learning_state;
CREATE POLICY "Users read own learning state"
  ON public.user_learning_state FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own learning state" ON public.user_learning_state;
CREATE POLICY "Users insert own learning state"
  ON public.user_learning_state FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users update own learning state" ON public.user_learning_state;
CREATE POLICY "Users update own learning state"
  ON public.user_learning_state FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users delete own learning state" ON public.user_learning_state;
CREATE POLICY "Users delete own learning state"
  ON public.user_learning_state FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ── 3. User Bookmarks ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id text NOT NULL CHECK (char_length(item_id) BETWEEN 1 AND 200),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  url text NOT NULL CHECK (url ~ '^/'),
  section_label text NOT NULL DEFAULT 'Handbook',
  item_type text NOT NULL DEFAULT 'lesson' CHECK (item_type IN ('lesson', 'project', 'troubleshooting', 'reference', 'tool', 'ai')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_id)
);

CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user_created ON public.user_bookmarks (user_id, created_at DESC);

ALTER TABLE public.user_bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own bookmarks" ON public.user_bookmarks;
CREATE POLICY "Users read own bookmarks"
  ON public.user_bookmarks FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own bookmarks" ON public.user_bookmarks;
CREATE POLICY "Users insert own bookmarks"
  ON public.user_bookmarks FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users update own bookmarks" ON public.user_bookmarks;
CREATE POLICY "Users update own bookmarks"
  ON public.user_bookmarks FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users delete own bookmarks" ON public.user_bookmarks;
CREATE POLICY "Users delete own bookmarks"
  ON public.user_bookmarks FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ── 4. User Recent Activity ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_recent_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id text NOT NULL CHECK (char_length(item_id) BETWEEN 1 AND 200),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  url text NOT NULL CHECK (url ~ '^/'),
  section_label text NOT NULL DEFAULT 'Handbook',
  activity_type text NOT NULL CHECK (activity_type IN ('viewed', 'completed', 'bookmarked', 'devlab_completed')),
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_recent_activity_user_time ON public.user_recent_activity (user_id, occurred_at DESC);

ALTER TABLE public.user_recent_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own activity" ON public.user_recent_activity;
CREATE POLICY "Users read own activity"
  ON public.user_recent_activity FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own activity" ON public.user_recent_activity;
CREATE POLICY "Users insert own activity"
  ON public.user_recent_activity FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users delete own activity" ON public.user_recent_activity;
CREATE POLICY "Users delete own activity"
  ON public.user_recent_activity FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ── 5. User Learning Paths ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id text NOT NULL CHECK (char_length(goal_id) BETWEEN 1 AND 80),
  goal_title text NOT NULL CHECK (char_length(goal_title) BETWEEN 1 AND 120),
  skill_level text NOT NULL CHECK (skill_level IN ('beginner', 'intermediate', 'advanced')),
  selected_technologies text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, goal_id)
);

CREATE INDEX IF NOT EXISTS idx_user_learning_paths_user ON public.user_learning_paths (user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_user_learning_paths_updated_at ON public.user_learning_paths;
CREATE TRIGGER trg_user_learning_paths_updated_at
  BEFORE UPDATE ON public.user_learning_paths
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.user_learning_paths ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own learning paths" ON public.user_learning_paths;
CREATE POLICY "Users read own learning paths"
  ON public.user_learning_paths FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own learning paths" ON public.user_learning_paths;
CREATE POLICY "Users insert own learning paths"
  ON public.user_learning_paths FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users update own learning paths" ON public.user_learning_paths;
CREATE POLICY "Users update own learning paths"
  ON public.user_learning_paths FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users delete own learning paths" ON public.user_learning_paths;
CREATE POLICY "Users delete own learning paths"
  ON public.user_learning_paths FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ── 6. User Path Progress ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_path_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  path_id uuid NOT NULL REFERENCES public.user_learning_paths(id) ON DELETE CASCADE,
  step_id text NOT NULL CHECK (char_length(step_id) BETWEEN 1 AND 160),
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, path_id, step_id)
);

CREATE INDEX IF NOT EXISTS idx_user_path_progress_user_path ON public.user_path_progress (user_id, path_id);

DROP TRIGGER IF EXISTS trg_user_path_progress_updated_at ON public.user_path_progress;
CREATE TRIGGER trg_user_path_progress_updated_at
  BEFORE UPDATE ON public.user_path_progress
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.user_path_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own path progress" ON public.user_path_progress;
CREATE POLICY "Users read own path progress"
  ON public.user_path_progress FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own path progress" ON public.user_path_progress;
CREATE POLICY "Users insert own path progress"
  ON public.user_path_progress FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users update own path progress" ON public.user_path_progress;
CREATE POLICY "Users update own path progress"
  ON public.user_path_progress FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users delete own path progress" ON public.user_path_progress;
CREATE POLICY "Users delete own path progress"
  ON public.user_path_progress FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ── 7. User DevLab Progress ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_dev_lab_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scenario_id text NOT NULL CHECK (char_length(scenario_id) BETWEEN 1 AND 120),
  completed boolean NOT NULL DEFAULT false,
  best_score integer NOT NULL DEFAULT 0 CHECK (best_score BETWEEN 0 AND 100),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  hints_used integer NOT NULL DEFAULT 0 CHECK (hints_used >= 0),
  clues_inspected integer NOT NULL DEFAULT 0 CHECK (clues_inspected >= 0),
  achievements text[] NOT NULL DEFAULT '{}',
  last_attempt_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, scenario_id)
);

CREATE INDEX IF NOT EXISTS idx_user_dev_lab_user ON public.user_dev_lab_progress (user_id, last_attempt_at DESC);

DROP TRIGGER IF EXISTS trg_user_dev_lab_updated_at ON public.user_dev_lab_progress;
CREATE TRIGGER trg_user_dev_lab_updated_at
  BEFORE UPDATE ON public.user_dev_lab_progress
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.user_dev_lab_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own devlab progress" ON public.user_dev_lab_progress;
CREATE POLICY "Users read own devlab progress"
  ON public.user_dev_lab_progress FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own devlab progress" ON public.user_dev_lab_progress;
CREATE POLICY "Users insert own devlab progress"
  ON public.user_dev_lab_progress FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users update own devlab progress" ON public.user_dev_lab_progress;
CREATE POLICY "Users update own devlab progress"
  ON public.user_dev_lab_progress FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users delete own devlab progress" ON public.user_dev_lab_progress;
CREATE POLICY "Users delete own devlab progress"
  ON public.user_dev_lab_progress FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ── 8. Community Submissions (Moderated) ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.community_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL CHECK (char_length(author_name) BETWEEN 1 AND 80),
  category text NOT NULL CHECK (
    category IN (
      'programming_tip',
      'troubleshooting',
      'useful_command',
      'developer_resource',
      'project_idea',
      'tutorial_suggestion'
    )
  ),
  title text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 140),
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 15 AND 400),
  content text NOT NULL CHECK (char_length(content) BETWEEN 20 AND 5000),
  reference_url text CHECK (reference_url IS NULL OR reference_url = '' OR reference_url ~ '^https://'),
  tags text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected')),
  reviewer_notes text,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_community_submissions_status_created ON public.community_submissions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_submissions_user ON public.community_submissions (user_id, created_at DESC);

-- Spam protection: cap pending submissions per user at 5
CREATE OR REPLACE FUNCTION private.limit_pending_submissions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  pending_count integer;
BEGIN
  IF NOT private.is_admin() THEN
    SELECT COUNT(*) INTO pending_count
    FROM public.community_submissions
    WHERE user_id = NEW.user_id AND status IN ('pending', 'under_review');

    IF pending_count >= 5 THEN
      RAISE EXCEPTION 'Rate limit reached: you already have 5 submissions awaiting review.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_community_submissions_updated_at ON public.community_submissions;
CREATE TRIGGER trg_community_submissions_updated_at
  BEFORE UPDATE ON public.community_submissions
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_community_submissions_rate_limit ON public.community_submissions;
CREATE TRIGGER trg_community_submissions_rate_limit
  BEFORE INSERT ON public.community_submissions
  FOR EACH ROW EXECUTE FUNCTION private.limit_pending_submissions();

ALTER TABLE public.community_submissions ENABLE ROW LEVEL SECURITY;

-- Public visitors can ONLY read approved submissions
DROP POLICY IF EXISTS "Public can read approved submissions" ON public.community_submissions;
CREATE POLICY "Public can read approved submissions"
  ON public.community_submissions FOR SELECT
  TO anon
  USING (status = 'approved');

-- Authenticated users can read approved submissions, their own submissions, or all if admin
DROP POLICY IF EXISTS "Authenticated read approved or own submissions" ON public.community_submissions;
CREATE POLICY "Authenticated read approved or own submissions"
  ON public.community_submissions FOR SELECT
  TO authenticated
  USING (status = 'approved' OR (SELECT auth.uid()) = user_id OR private.is_admin());

-- Regular users can only insert pending submissions for themselves (cannot self-approve!)
DROP POLICY IF EXISTS "Users can submit pending contributions" ON public.community_submissions;
CREATE POLICY "Users can submit pending contributions"
  ON public.community_submissions FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

-- Authors may edit their own pending submissions (must stay pending); admins may moderate any status
DROP POLICY IF EXISTS "Authors edit pending or admins moderate" ON public.community_submissions;
CREATE POLICY "Authors edit pending or admins moderate"
  ON public.community_submissions FOR UPDATE
  TO authenticated
  USING (
    ((SELECT auth.uid()) = user_id AND status = 'pending')
    OR private.is_admin()
  )
  WITH CHECK (
    ((SELECT auth.uid()) = user_id AND status = 'pending' AND reviewed_by IS NULL)
    OR private.is_admin()
  );

-- Authors may delete their own pending submissions; admins may delete any
DROP POLICY IF EXISTS "Authors delete own pending or admins delete" ON public.community_submissions;
CREATE POLICY "Authors delete own pending or admins delete"
  ON public.community_submissions FOR DELETE
  TO authenticated
  USING (
    ((SELECT auth.uid()) = user_id AND status = 'pending')
    OR private.is_admin()
  );

-- ── 9. Notifications (In-App) ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (
    kind IN ('learning_reminder', 'new_material', 'bookmark_update', 'submission_status', 'account_security')
  ),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 140),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  action_url text CHECK (action_url IS NULL OR action_url ~ '^/'),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON public.notifications (user_id, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
CREATE POLICY "Users read own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users delete own notifications" ON public.notifications;
CREATE POLICY "Users delete own notifications"
  ON public.notifications FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Notify author automatically when submission status changes (respecting user_preferences)
CREATE OR REPLACE FUNCTION private.notify_submission_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  wants_notice boolean := true;
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('under_review', 'approved', 'rejected') THEN
    SELECT COALESCE(submission_status_updates, true)
    INTO wants_notice
    FROM public.user_preferences
    WHERE user_id = NEW.user_id;

    IF COALESCE(wants_notice, true) THEN
      INSERT INTO public.notifications (user_id, kind, title, body, action_url)
      VALUES (
        NEW.user_id,
        'submission_status',
        'Community submission ' || replace(NEW.status, '_', ' '),
        '"' || NEW.title || '" is now ' || replace(NEW.status, '_', ' ') ||
          CASE WHEN NEW.reviewer_notes IS NOT NULL AND NEW.reviewer_notes <> '' THEN ' — Note: ' || NEW.reviewer_notes ELSE '.' END,
        '/community'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_submission_status ON public.community_submissions;
CREATE TRIGGER trg_notify_submission_status
  AFTER UPDATE ON public.community_submissions
  FOR EACH ROW EXECUTE FUNCTION private.notify_submission_status_change();

-- ── 10. User Preferences ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  learning_reminders boolean NOT NULL DEFAULT false,
  new_learning_materials boolean NOT NULL DEFAULT true,
  bookmarked_updates boolean NOT NULL DEFAULT true,
  submission_status_updates boolean NOT NULL DEFAULT true,
  important_account_notices boolean NOT NULL DEFAULT true,
  preferred_terminal text NOT NULL DEFAULT 'powershell' CHECK (preferred_terminal IN ('powershell', 'bash')),
  preferred_track text NOT NULL DEFAULT 'web' CHECK (preferred_track IN ('python', 'javascript', 'web', 'backend')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own preferences" ON public.user_preferences;
CREATE POLICY "Users read own preferences"
  ON public.user_preferences FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users insert own preferences" ON public.user_preferences;
CREATE POLICY "Users insert own preferences"
  ON public.user_preferences FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users update own preferences" ON public.user_preferences;
CREATE POLICY "Users update own preferences"
  ON public.user_preferences FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- ── Auto-provision profile, preferences & learning state on signup ───────────

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  default_name text;
BEGIN
  default_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    split_part(COALESCE(NEW.email, 'learner'), '@', 1)
  );

  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, left(default_name, 80))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_learning_state (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.notifications (user_id, kind, title, body, action_url)
  VALUES (
    NEW.id,
    'account_security',
    'Welcome to Dev Handbook Cloud Sync',
    'Your progress, bookmarks, learning roadmaps, and DevLab history are now ready to sync across devices.',
    '/dashboard'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

-- ── Explicit Data API Grants (least privilege) ───────────────────────────────

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.community_submissions TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.profiles,
  public.user_learning_state,
  public.user_bookmarks,
  public.user_recent_activity,
  public.user_learning_paths,
  public.user_path_progress,
  public.user_dev_lab_progress,
  public.community_submissions,
  public.notifications,
  public.user_preferences
TO authenticated;
