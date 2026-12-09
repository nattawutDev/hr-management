-- People put forward for a vacant post from the position matching (insight module).
-- CreateTable
CREATE TABLE "insight_nomination" (
    "id" TEXT NOT NULL,
    "position_no" TEXT NOT NULL,
    "person_key" TEXT NOT NULL,
    "person_name" TEXT NOT NULL,
    "dept_key" TEXT NOT NULL,
    "dept_name" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "by_role" TEXT NOT NULL,
    "created_at" DATE NOT NULL,
    "decided_at" DATE,
    "imported_at" DATE,
    "person_id" TEXT,
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "insight_nomination_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "insight_nomination_position_no_idx" ON "insight_nomination"("position_no");
