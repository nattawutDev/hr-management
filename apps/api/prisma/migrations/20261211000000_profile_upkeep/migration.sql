-- 11 Dec 2026: the SA's M1B (keeping an e-record up to date).
-- profile: one table for the three kinds of work on a record that already exists: a movement the registrar records,
-- an owner's request to change personal data, a yearly retirement round. Additive: nothing existing is touched.

-- CreateTable
CREATE TABLE "profile_upkeep" (
    "no" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "person_id" TEXT,
    "status" TEXT NOT NULL,
    "step" TEXT,
    "data" JSONB NOT NULL,
    "created_at" DATE NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "profile_upkeep_pkey" PRIMARY KEY ("no")
);

-- CreateIndex
CREATE INDEX "profile_upkeep_person_id_idx" ON "profile_upkeep"("person_id");
