ALTER TABLE public.store_expenses
  ADD COLUMN IF NOT EXISTS cancelled_by uuid,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS cancellation_reason text;

ALTER TABLE public.store_expenses
  DROP CONSTRAINT IF EXISTS store_expenses_cancellation_metadata_check;
ALTER TABLE public.store_expenses
  ADD CONSTRAINT store_expenses_cancellation_metadata_check
  CHECK (
    status <> 'cancelled'
    OR (
      cancelled_by IS NOT NULL
      AND cancelled_at IS NOT NULL
      AND NULLIF(btrim(cancellation_reason), '') IS NOT NULL
    )
  );

ALTER TABLE public.cash_deposits
  ADD COLUMN IF NOT EXISTS cancelled_by uuid,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS cancellation_reason text;

ALTER TABLE public.cash_deposits
  DROP CONSTRAINT IF EXISTS cash_deposits_status_check;
ALTER TABLE public.cash_deposits
  ADD CONSTRAINT cash_deposits_status_check
  CHECK (status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'cancelled'::text]));

ALTER TABLE public.cash_deposits
  DROP CONSTRAINT IF EXISTS cash_deposits_cancellation_metadata_check;
ALTER TABLE public.cash_deposits
  ADD CONSTRAINT cash_deposits_cancellation_metadata_check
  CHECK (
    status <> 'cancelled'
    OR (
      cancelled_by IS NOT NULL
      AND cancelled_at IS NOT NULL
      AND NULLIF(btrim(cancellation_reason), '') IS NOT NULL
    )
  );