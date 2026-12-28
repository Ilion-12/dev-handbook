-- Allow database administrators (SQL Editor / postgres / service_role) to promote
-- the initial admin user, while continuing to block any authenticated browser user
-- from escalating their own role.

CREATE OR REPLACE FUNCTION private.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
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
