-- AlterTable
ALTER TABLE "Message" ADD COLUMN "provider" TEXT,
ADD COLUMN "model" TEXT,
ADD COLUMN "promptTokens" INTEGER,
ADD COLUMN "completionTokens" INTEGER,
ADD COLUMN "totalTokens" INTEGER,
ADD COLUMN "cost" DOUBLE PRECISION;
