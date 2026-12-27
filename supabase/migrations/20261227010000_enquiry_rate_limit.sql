-- Enquiry API rate limiting. The private schema is not exposed through the Supabase Data API.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO service_role;

CREATE TABLE IF NOT EXISTS private.api_rate_limits (
  key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  request_count integer NOT NULL CHECK (request_count >= 0)
);
CREATE INDEX IF NOT EXISTS api_rate_limits_window_idx
  ON private.api_rate_limits (window_started_at);
REVOKE ALL ON TABLE private.api_rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE private.api_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.check_enquiry_rate_limit(p_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  current_count integer;
BEGIN
  IF p_key IS NULL OR length(p_key) < 32 OR length(p_key) > 128 THEN
    RETURN false;
  END IF;

  -- Opportunistically expire stale IP hashes to keep storage bounded.
  DELETE FROM private.api_rate_limits
  WHERE window_started_at < pg_catalog.now() - interval '1 day';

  INSERT INTO private.api_rate_limits AS limits (key, window_started_at, request_count)
  VALUES (p_key, pg_catalog.now(), 1)
  ON CONFLICT (key) DO UPDATE
  SET
    window_started_at = CASE
      WHEN limits.window_started_at <= pg_catalog.now() - interval '60 seconds'
        THEN pg_catalog.now()
      ELSE limits.window_started_at
    END,
    request_count = CASE
      WHEN limits.window_started_at <= pg_catalog.now() - interval '60 seconds'
        THEN 1
      ELSE limits.request_count + 1
    END
  RETURNING request_count INTO current_count;

  RETURN current_count <= 5;
END;
$function$;

REVOKE ALL ON FUNCTION public.check_enquiry_rate_limit(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_enquiry_rate_limit(text) TO service_role;
