CREATE TYPE "core"."acao_auditoria" AS ENUM('CRIOU', 'EDITOU', 'EXCLUIU');--> statement-breakpoint
CREATE TABLE "core"."auditoria" (
	"id" serial PRIMARY KEY NOT NULL,
	"quando" timestamp with time zone DEFAULT now() NOT NULL,
	"usuario_id" integer,
	"usuario_nome" text,
	"usuario_email" text NOT NULL,
	"modulo" text NOT NULL,
	"acao" "core"."acao_auditoria" NOT NULL,
	"entidade" text NOT NULL,
	"registro_id" text,
	"descricao" text NOT NULL,
	"link" text
);
--> statement-breakpoint
ALTER TABLE "core"."auditoria" ADD CONSTRAINT "auditoria_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "core"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "auditoria_quando_idx" ON "core"."auditoria" USING btree ("quando");--> statement-breakpoint
CREATE INDEX "auditoria_modulo_idx" ON "core"."auditoria" USING btree ("modulo");--> statement-breakpoint
CREATE INDEX "auditoria_usuario_idx" ON "core"."auditoria" USING btree ("usuario_id");