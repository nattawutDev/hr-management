-- 21 Dec 2026: the work engine for seven systems from the SA's flows of 21 Dec 2569 (develop, perf, hipps, pay,
-- discipline, grievance, appeal). work: one table for their pieces of work. Additive: nothing existing is touched.

-- CreateTable
CREATE TABLE "work_case" (
    "no" TEXT NOT NULL,
    "system" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "person_id" TEXT,
    "status" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "created_at" DATE NOT NULL,
    "updated_at" DATE NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "work_case_pkey" PRIMARY KEY ("no")
);

-- CreateIndex
CREATE INDEX "work_case_system_idx" ON "work_case"("system");
