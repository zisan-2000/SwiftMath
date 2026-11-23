BEGIN;

-- CreateTable
CREATE TABLE "flash_anzan_set" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "numberIntervalMs" INTEGER NOT NULL DEFAULT 1600,
    "answerDurationMs" INTEGER NOT NULL DEFAULT 10000,
    "questionGapMs" INTEGER NOT NULL DEFAULT 5000,
    "answerMode" TEXT NOT NULL DEFAULT 'END',
    "soundEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "flash_anzan_set_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flash_anzan_question" (
    "id" TEXT NOT NULL,
    "setId" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "terms" INTEGER[],
    "numberIntervalMs" INTEGER,
    "answerDurationMs" INTEGER,
    "questionGapMs" INTEGER,

    CONSTRAINT "flash_anzan_question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flash_anzan_level" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "minAccuracy" INTEGER NOT NULL DEFAULT 80,
    "requiredPasses" INTEGER NOT NULL DEFAULT 2,
    "consecutive" BOOLEAN NOT NULL DEFAULT true,
    "minQuestions" INTEGER NOT NULL DEFAULT 2,
    "maxIntervalMs" INTEGER NOT NULL DEFAULT 2000,
    "requiresApproval" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "flash_anzan_level_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flash_anzan_assignment" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "setId" TEXT NOT NULL,
    "levelId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "originGroupId" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "snapshot" JSONB NOT NULL,
    "opensAt" TIMESTAMP(3) NOT NULL,
    "dueAt" TIMESTAMP(3),
    "attemptLimit" INTEGER NOT NULL DEFAULT 3,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flash_anzan_assignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flash_anzan_recipient" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flash_anzan_recipient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flash_anzan_attempt" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "attemptNumber" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "levelIdSnapshot" TEXT NOT NULL,
    "ruleSnapshot" JSONB NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "correctCount" INTEGER NOT NULL DEFAULT 0,
    "accuracy" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "qualified" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "flash_anzan_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flash_anzan_answer" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "studentAnswer" INTEGER,
    "correctAnswer" INTEGER NOT NULL,
    "isCorrect" BOOLEAN NOT NULL DEFAULT false,
    "lockedAt" TIMESTAMP(3),

    CONSTRAINT "flash_anzan_answer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flash_anzan_progress" (
    "studentId" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "levelId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "flash_anzan_progress_pkey" PRIMARY KEY ("studentId")
);

-- CreateTable
CREATE TABLE "flash_anzan_promotion" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "fromLevelId" TEXT NOT NULL,
    "toLevelId" TEXT,
    "fromName" TEXT NOT NULL,
    "toName" TEXT,
    "attemptId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flash_anzan_promotion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flash_anzan_event" (
    "id" TEXT NOT NULL,
    "instituteId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flash_anzan_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "flash_anzan_set_instituteId_createdById_status_idx" ON "flash_anzan_set"("instituteId", "createdById", "status");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_set_id_instituteId_key" ON "flash_anzan_set"("id", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_question_setId_position_key" ON "flash_anzan_question"("setId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_level_id_instituteId_key" ON "flash_anzan_level"("id", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_level_instituteId_orderIndex_key" ON "flash_anzan_level"("instituteId", "orderIndex");

-- CreateIndex
CREATE INDEX "flash_anzan_assignment_instituteId_originGroupId_status_idx" ON "flash_anzan_assignment"("instituteId", "originGroupId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_assignment_id_instituteId_key" ON "flash_anzan_assignment"("id", "instituteId");

-- CreateIndex
CREATE INDEX "flash_anzan_recipient_instituteId_studentId_idx" ON "flash_anzan_recipient"("instituteId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_recipient_assignmentId_studentId_key" ON "flash_anzan_recipient"("assignmentId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_recipient_id_instituteId_key" ON "flash_anzan_recipient"("id", "instituteId");

-- CreateIndex
CREATE INDEX "flash_anzan_attempt_instituteId_status_idx" ON "flash_anzan_attempt"("instituteId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_attempt_recipientId_attemptNumber_key" ON "flash_anzan_attempt"("recipientId", "attemptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_attempt_id_instituteId_key" ON "flash_anzan_attempt"("id", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_answer_attemptId_position_key" ON "flash_anzan_answer"("attemptId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_progress_studentId_instituteId_key" ON "flash_anzan_progress"("studentId", "instituteId");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_promotion_attemptId_key" ON "flash_anzan_promotion"("attemptId");

-- CreateIndex
CREATE INDEX "flash_anzan_promotion_instituteId_status_idx" ON "flash_anzan_promotion"("instituteId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_promotion_studentId_fromLevelId_key" ON "flash_anzan_promotion"("studentId", "fromLevelId");

-- CreateIndex
CREATE UNIQUE INDEX "flash_anzan_promotion_attemptId_instituteId_key" ON "flash_anzan_promotion"("attemptId", "instituteId");

-- CreateIndex
CREATE INDEX "flash_anzan_event_instituteId_createdAt_idx" ON "flash_anzan_event"("instituteId", "createdAt");

-- AddForeignKey
ALTER TABLE "flash_anzan_set" ADD CONSTRAINT "flash_anzan_set_instituteId_fkey" FOREIGN KEY ("instituteId") REFERENCES "institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_set" ADD CONSTRAINT "flash_anzan_set_createdById_instituteId_fkey" FOREIGN KEY ("createdById", "instituteId") REFERENCES "user"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_question" ADD CONSTRAINT "flash_anzan_question_setId_instituteId_fkey" FOREIGN KEY ("setId", "instituteId") REFERENCES "flash_anzan_set"("id", "instituteId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_level" ADD CONSTRAINT "flash_anzan_level_instituteId_fkey" FOREIGN KEY ("instituteId") REFERENCES "institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_assignment" ADD CONSTRAINT "flash_anzan_assignment_instituteId_fkey" FOREIGN KEY ("instituteId") REFERENCES "institute"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_assignment" ADD CONSTRAINT "flash_anzan_assignment_setId_instituteId_fkey" FOREIGN KEY ("setId", "instituteId") REFERENCES "flash_anzan_set"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_assignment" ADD CONSTRAINT "flash_anzan_assignment_levelId_instituteId_fkey" FOREIGN KEY ("levelId", "instituteId") REFERENCES "flash_anzan_level"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_assignment" ADD CONSTRAINT "flash_anzan_assignment_createdById_instituteId_fkey" FOREIGN KEY ("createdById", "instituteId") REFERENCES "user"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_assignment" ADD CONSTRAINT "flash_anzan_assignment_originGroupId_instituteId_fkey" FOREIGN KEY ("originGroupId", "instituteId") REFERENCES "group"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_recipient" ADD CONSTRAINT "flash_anzan_recipient_assignmentId_instituteId_fkey" FOREIGN KEY ("assignmentId", "instituteId") REFERENCES "flash_anzan_assignment"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_recipient" ADD CONSTRAINT "flash_anzan_recipient_studentId_instituteId_fkey" FOREIGN KEY ("studentId", "instituteId") REFERENCES "user"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_attempt" ADD CONSTRAINT "flash_anzan_attempt_recipientId_instituteId_fkey" FOREIGN KEY ("recipientId", "instituteId") REFERENCES "flash_anzan_recipient"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_answer" ADD CONSTRAINT "flash_anzan_answer_attemptId_instituteId_fkey" FOREIGN KEY ("attemptId", "instituteId") REFERENCES "flash_anzan_attempt"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_progress" ADD CONSTRAINT "flash_anzan_progress_studentId_instituteId_fkey" FOREIGN KEY ("studentId", "instituteId") REFERENCES "user"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_progress" ADD CONSTRAINT "flash_anzan_progress_levelId_instituteId_fkey" FOREIGN KEY ("levelId", "instituteId") REFERENCES "flash_anzan_level"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_promotion" ADD CONSTRAINT "flash_anzan_promotion_studentId_instituteId_fkey" FOREIGN KEY ("studentId", "instituteId") REFERENCES "user"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_promotion" ADD CONSTRAINT "flash_anzan_promotion_fromLevelId_instituteId_fkey" FOREIGN KEY ("fromLevelId", "instituteId") REFERENCES "flash_anzan_level"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_promotion" ADD CONSTRAINT "flash_anzan_promotion_toLevelId_instituteId_fkey" FOREIGN KEY ("toLevelId", "instituteId") REFERENCES "flash_anzan_level"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flash_anzan_promotion" ADD CONSTRAINT "flash_anzan_promotion_attemptId_instituteId_fkey" FOREIGN KEY ("attemptId", "instituteId") REFERENCES "flash_anzan_attempt"("id", "instituteId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain constraints affect only new Flash Anzan tables.
CREATE UNIQUE INDEX "flash_anzan_assignment_createdById_requestId_key" ON "flash_anzan_assignment"("createdById", "requestId");
ALTER TABLE flash_anzan_set ADD CONSTRAINT flash_set_state CHECK (status IN ('DRAFT','PUBLISHED','ARCHIVED') AND "answerMode" IN ('EACH','END') AND revision > 0 AND "numberIntervalMs" BETWEEN 200 AND 10000 AND "answerDurationMs" BETWEEN 1000 AND 120000 AND "questionGapMs" BETWEEN 0 AND 30000);
ALTER TABLE flash_anzan_question ADD CONSTRAINT flash_question_terms CHECK (terms IS NOT NULL AND cardinality(terms) BETWEEN 2 AND 50 AND position >= 0);
ALTER TABLE flash_anzan_level ADD CONSTRAINT flash_level_rules CHECK ("orderIndex" > 0 AND "minAccuracy" BETWEEN 1 AND 100 AND "requiredPasses" BETWEEN 1 AND 20 AND "minQuestions" BETWEEN 1 AND 50 AND "maxIntervalMs" BETWEEN 200 AND 10000);
ALTER TABLE flash_anzan_assignment ADD CONSTRAINT flash_assignment_state CHECK (status IN ('ACTIVE','CANCELED','ARCHIVED') AND "targetType" IN ('STUDENT','GROUP') AND "attemptLimit" BETWEEN 1 AND 20 AND ("dueAt" IS NULL OR "dueAt" > "opensAt"));
ALTER TABLE flash_anzan_attempt ADD CONSTRAINT flash_attempt_state CHECK (status IN ('IN_PROGRESS','COMPLETED','INTERRUPTED') AND "attemptNumber">0 AND accuracy BETWEEN 0 AND 100 AND "expiresAt">"startedAt");
ALTER TABLE flash_anzan_promotion ADD CONSTRAINT flash_promotion_state CHECK (status IN ('PENDING','APPROVED'));

CREATE FUNCTION flash_anzan_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Flash Anzan audit events are append-only'; END; $$;
CREATE TRIGGER flash_event_immutable BEFORE UPDATE OR DELETE ON flash_anzan_event FOR EACH ROW EXECUTE FUNCTION flash_anzan_append_only();
CREATE TRIGGER flash_event_no_truncate BEFORE TRUNCATE ON flash_anzan_event FOR EACH STATEMENT EXECUTE FUNCTION flash_anzan_append_only();

CREATE FUNCTION flash_anzan_assignment_snapshot_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (to_jsonb(NEW) - 'status') IS DISTINCT FROM (to_jsonb(OLD) - 'status') THEN
   RAISE EXCEPTION 'Published Flash assignment snapshots and scope are immutable';
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER flash_assignment_snapshot_immutable BEFORE UPDATE ON flash_anzan_assignment FOR EACH ROW EXECUTE FUNCTION flash_anzan_assignment_snapshot_guard();

CREATE FUNCTION flash_anzan_locked_answer_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD."lockedAt" IS NOT NULL OR NEW."correctAnswer" IS DISTINCT FROM OLD."correctAnswer" OR NEW."attemptId" IS DISTINCT FROM OLD."attemptId" OR NEW."instituteId" IS DISTINCT FROM OLD."instituteId" OR NEW.position IS DISTINCT FROM OLD.position THEN
   RAISE EXCEPTION 'Flash answer snapshot or locked answer cannot be changed';
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER flash_locked_answer_immutable BEFORE UPDATE ON flash_anzan_answer FOR EACH ROW EXECUTE FUNCTION flash_anzan_locked_answer_guard();

COMMIT;
