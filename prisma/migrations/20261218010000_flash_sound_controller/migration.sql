-- Null retains legacy READY-only sessions. Existing assignment snapshots stay intact.
ALTER TABLE "institute" ADD COLUMN "flashSoundPolicy" JSONB;
ALTER TABLE "user" ADD COLUMN "flashSoundPreference" JSONB;
ALTER TABLE "flash_anzan_set" ADD COLUMN "soundSettings" JSONB;
