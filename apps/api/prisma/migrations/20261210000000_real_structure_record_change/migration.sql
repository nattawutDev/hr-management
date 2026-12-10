-- 10 Dec 2026: the SA team's feedback of 9 Dec 2569.
-- org: the office's real structure (unit kinds, staff of four kinds), what a vacant post waits for, changes of the
--      structure with their resolutions and orders (M2B).
-- profile: date of birth, the nine items of personal data, the e-record's progress (M1A), user accounts and who may make them.
-- recruitment: what a person recorded on a step's form.
-- Every column is nullable or has a default, so a build from before this migration keeps working.

-- AlterTable
ALTER TABLE "org_unit" ADD COLUMN     "kind" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "frame_emp" INTEGER,
ADD COLUMN     "frame_perm" INTEGER,
ADD COLUMN     "frame_temp" INTEGER;

-- AlterTable
ALTER TABLE "org_position" ADD COLUMN     "role_title" TEXT,
ADD COLUMN     "block_note" TEXT,
ADD COLUMN     "change_no" TEXT;

-- AlterTable
ALTER TABLE "profile_person" ADD COLUMN     "born_at" DATE,
ADD COLUMN     "personal" JSONB,
ADD COLUMN     "personal_done" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "record" JSONB;

-- AlterTable
ALTER TABLE "recruit_case_log" ADD COLUMN     "data" JSONB;

-- CreateTable
CREATE TABLE "org_change" (
    "no" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "position_no" TEXT,
    "unit_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "step" TEXT,
    "data" JSONB NOT NULL,
    "effective_at" DATE,
    "created_at" DATE NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "org_change_pkey" PRIMARY KEY ("no")
);

-- CreateTable
CREATE TABLE "profile_account" (
    "id" TEXT NOT NULL,
    "person_id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_by_name" TEXT NOT NULL,
    "created_at" DATE NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "profile_account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_setting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,

    CONSTRAINT "profile_setting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "org_change_position_no_idx" ON "org_change"("position_no");

-- CreateIndex
CREATE UNIQUE INDEX "profile_account_person_id_key" ON "profile_account"("person_id");

-- CreateIndex
CREATE UNIQUE INDEX "profile_account_username_key" ON "profile_account"("username");
