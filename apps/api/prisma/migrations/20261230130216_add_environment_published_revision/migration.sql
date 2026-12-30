-- AlterTable
ALTER TABLE "Environment" ADD COLUMN     "publishedRevision" INTEGER;
UPDATE "Environment" e
SET "publishedRevision" = (
  SELECT ps."draftRevision"
  FROM "PublishedSnapshot" ps
  WHERE ps."environmentId" = e."id"
    AND ps."status" = 'ACTIVE'
  ORDER BY ps."version" DESC
  LIMIT 1
)
WHERE EXISTS (
  SELECT 1
  FROM "PublishedSnapshot" ps
  WHERE ps."environmentId" = e."id"
    AND ps."status" = 'ACTIVE'
);