CREATE TABLE "post_asset" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "pathname" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_asset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "post_asset_postId_pathname_key" ON "post_asset"("postId", "pathname");

ALTER TABLE "post_asset"
ADD CONSTRAINT "post_asset_postId_fkey"
FOREIGN KEY ("postId") REFERENCES "post"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
