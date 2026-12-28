-- Fix: prevent_role_escalation must be SECURITY INVOKER so `current_user`
-- reflects the actual caller (`authenticated` vs `postgres`/`service_role`),
-- never the function owner.

CREATE OR REPLACE FUNCTION private.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF current_user NOT IN ('postgres', 'supabase_admin', 'service_role')
       AND NOT private.is_admin() THEN
      RAISE EXCEPTION 'Only administrators may change account roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
