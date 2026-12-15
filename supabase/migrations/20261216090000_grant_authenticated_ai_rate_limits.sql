-- Permit the authenticated rate-limit RPC to access only its own counter rows.
-- The table's existing RLS policies remain the row-level security boundary.
GRANT SELECT, INSERT, UPDATE ON TABLE public.ai_rate_limits TO authenticated;

-- Explicitly keep destructive and administrative table privileges unavailable.
REVOKE DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.ai_rate_limits FROM authenticated;
