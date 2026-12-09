-- Additive migration. Existing answers remain intact and start pending review.
ALTER TABLE "SatisfactionResponse"
  ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "reviewedById" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'SatisfactionResponse_reviewedById_fkey'
      AND conrelid = '"SatisfactionResponse"'::regclass
  ) THEN
    ALTER TABLE "SatisfactionResponse"
      ADD CONSTRAINT "SatisfactionResponse_reviewedById_fkey"
      FOREIGN KEY ("reviewedById") REFERENCES "Professional"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "SatisfactionResponse_reviewedAt_submittedAt_idx"
  ON "SatisfactionResponse" ("reviewedAt", "submittedAt");
