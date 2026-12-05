ALTER TABLE "post" ADD COLUMN "locked" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "post_locked_idx" ON "post"("locked");
