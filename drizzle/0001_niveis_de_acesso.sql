ALTER TABLE "core"."acessos" ALTER COLUMN "papel" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "core"."acessos" ALTER COLUMN "papel" SET DEFAULT 'LEITOR'::text;--> statement-breakpoint
-- Admin e Membro de uma funcionalidade passam a Editor (continuam vendo, adicionando e editando).
UPDATE "core"."acessos" SET "papel" = 'EDITOR' WHERE "papel" IN ('ADMIN', 'MEMBRO');--> statement-breakpoint
DROP TYPE "core"."papel";--> statement-breakpoint
CREATE TYPE "core"."papel" AS ENUM('EDITOR', 'LEITOR');--> statement-breakpoint
ALTER TABLE "core"."acessos" ALTER COLUMN "papel" SET DEFAULT 'LEITOR'::"core"."papel";--> statement-breakpoint
ALTER TABLE "core"."acessos" ALTER COLUMN "papel" SET DATA TYPE "core"."papel" USING "papel"::"core"."papel";