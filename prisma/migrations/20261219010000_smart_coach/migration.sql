-- AlterTable
ALTER TABLE "institute" ADD COLUMN     "coachPolicy" JSONB;

-- CreateTable
CREATE TABLE "coach_run" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "lesson" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "variant" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "evidence" JSONB,

    CONSTRAINT "coach_run_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_guidance" (
    "studentId" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "lesson" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "assignedAt" TIMESTAMP(3),
    "physicalAt" TIMESTAMP(3),
    "physicalBy" TEXT,
    "note" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coach_guidance_pkey" PRIMARY KEY ("studentId","instituteId","lesson","version")
);

-- CreateTable
CREATE TABLE "coach_pass" (
    "studentId" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "digest" TEXT NOT NULL,
    "verifiedBy" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "redeemed" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coach_pass_pkey" PRIMARY KEY ("studentId","instituteId")
);

-- CreateIndex
CREATE INDEX "coach_run_instituteId_studentId_lesson_version_completedAt_idx" ON "coach_run"("instituteId", "studentId", "lesson", "version", "completedAt");

-- CreateIndex
CREATE UNIQUE INDEX "coach_pass_digest_key" ON "coach_pass"("digest");

-- AddForeignKey
ALTER TABLE "coach_run" ADD CONSTRAINT "coach_run_studentId_instituteId_fkey" FOREIGN KEY ("studentId", "instituteId") REFERENCES "user"("id", "instituteId") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "coach_guidance" ADD CONSTRAINT "coach_guidance_studentId_instituteId_fkey" FOREIGN KEY ("studentId", "instituteId") REFERENCES "user"("id", "instituteId") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "coach_pass" ADD CONSTRAINT "coach_pass_studentId_instituteId_fkey" FOREIGN KEY ("studentId", "instituteId") REFERENCES "user"("id", "instituteId") ON DELETE CASCADE ON UPDATE RESTRICT;
