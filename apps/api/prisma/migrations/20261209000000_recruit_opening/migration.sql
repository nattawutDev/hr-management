-- Vacant posts opened through channels (ข) competitive exam and (ค) special selection (recruitment module).
-- CreateTable
CREATE TABLE "recruit_opening" (
    "no" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "position_no" TEXT,
    "status" TEXT NOT NULL,
    "stage" INTEGER NOT NULL DEFAULT 0,
    "data" JSONB NOT NULL,
    "person_id" TEXT,
    "created_at" DATE NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "recruit_opening_pkey" PRIMARY KEY ("no")
);

-- CreateIndex
CREATE INDEX "recruit_opening_position_no_idx" ON "recruit_opening"("position_no");
