-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "org_unit" (
    "id" TEXT NOT NULL,
    "parent_id" TEXT,
    "name" TEXT NOT NULL,
    "head_title" TEXT NOT NULL,
    "head_pos_no" TEXT,
    "sort" INTEGER NOT NULL,

    CONSTRAINT "org_unit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "org_position" (
    "no" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "unit_id" TEXT NOT NULL,
    "occupant_id" TEXT,
    "case_no" TEXT,
    "sort" INTEGER NOT NULL,

    CONSTRAINT "org_position_pkey" PRIMARY KEY ("no")
);

-- CreateTable
CREATE TABLE "profile_person" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "born_be" INTEGER NOT NULL,
    "started_at" DATE NOT NULL,
    "education" TEXT NOT NULL,
    "skills" TEXT[],
    "other_dept" TEXT,
    "status" TEXT NOT NULL,
    "via_case_no" TEXT,
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "profile_person_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_ledger_entry" (
    "id" TEXT NOT NULL,
    "person_id" TEXT NOT NULL,
    "at" DATE NOT NULL,
    "type" TEXT NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "profile_ledger_entry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recruit_case" (
    "no" TEXT NOT NULL,
    "position_no" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "outcome" TEXT,
    "tokens" TEXT[],
    "lists" JSONB NOT NULL,
    "list_idx" INTEGER,
    "ptr" INTEGER,
    "person_id" TEXT,
    "opened_at" DATE NOT NULL,

    CONSTRAINT "recruit_case_pkey" PRIMARY KEY ("no")
);

-- CreateTable
CREATE TABLE "recruit_candidate" (
    "id" TEXT NOT NULL,
    "case_no" TEXT NOT NULL,
    "no" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "score" INTEGER,
    "rank" INTEGER,

    CONSTRAINT "recruit_candidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recruit_case_log" (
    "id" TEXT NOT NULL,
    "case_no" TEXT NOT NULL,
    "seq" INTEGER NOT NULL,
    "box" TEXT NOT NULL,
    "by" TEXT NOT NULL,
    "at" DATE NOT NULL,
    "choice" TEXT,
    "side" TEXT[],

    CONSTRAINT "recruit_case_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "number_series" (
    "key" TEXT NOT NULL,
    "next" INTEGER NOT NULL,

    CONSTRAINT "number_series_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "org_position_unit_id_idx" ON "org_position"("unit_id");

-- CreateIndex
CREATE INDEX "profile_ledger_entry_person_id_idx" ON "profile_ledger_entry"("person_id");

-- CreateIndex
CREATE UNIQUE INDEX "recruit_candidate_case_no_no_key" ON "recruit_candidate"("case_no", "no");

-- CreateIndex
CREATE UNIQUE INDEX "recruit_case_log_case_no_seq_key" ON "recruit_case_log"("case_no", "seq");

-- AddForeignKey
ALTER TABLE "profile_ledger_entry" ADD CONSTRAINT "profile_ledger_entry_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "profile_person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruit_candidate" ADD CONSTRAINT "recruit_candidate_case_no_fkey" FOREIGN KEY ("case_no") REFERENCES "recruit_case"("no") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruit_case_log" ADD CONSTRAINT "recruit_case_log_case_no_fkey" FOREIGN KEY ("case_no") REFERENCES "recruit_case"("no") ON DELETE CASCADE ON UPDATE CASCADE;

