/*
  Warnings:

  - The values [DEVELOPMENT,DESIGN,CONTENT,MARKETING,CONSULTATION,OTHER] on the enum `TaskType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "TaskType_new" AS ENUM ('INDEXED_JOURNAL', 'ABSTRACT_PROPOSAL', 'CONFERENCE_PAPER', 'THESIS', 'PROOF_EDITING', 'ASSIGNMENT', 'RESEARCH_PAPER', 'AUTHORSHIP_POSITION');
ALTER TABLE "tasks" ALTER COLUMN "type" TYPE "TaskType_new" USING ("type"::text::"TaskType_new");
ALTER TYPE "TaskType" RENAME TO "TaskType_old";
ALTER TYPE "TaskType_new" RENAME TO "TaskType";
DROP TYPE "public"."TaskType_old";
COMMIT;
