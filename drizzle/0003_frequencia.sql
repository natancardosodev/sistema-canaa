CREATE SCHEMA "frequencia";
--> statement-breakpoint
CREATE TYPE "frequencia"."situacao_presenca" AS ENUM('PRESENTE', 'FALTOU', 'JUSTIFICOU');--> statement-breakpoint
CREATE TYPE "frequencia"."tipo_encontro" AS ENUM('ENSAIO', 'CULTO', 'EVENTO');--> statement-breakpoint
CREATE TABLE "frequencia"."encontros" (
	"id" serial PRIMARY KEY NOT NULL,
	"data" date NOT NULL,
	"tipo" "frequencia"."tipo_encontro" NOT NULL,
	"descricao" text,
	"criado_por" integer,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "encontros_data_tipo_uq" UNIQUE("data","tipo")
);
--> statement-breakpoint
CREATE TABLE "frequencia"."presencas" (
	"encontro_id" integer NOT NULL,
	"componente_id" integer NOT NULL,
	"situacao" "frequencia"."situacao_presenca" NOT NULL,
	"observacao" text,
	CONSTRAINT "presencas_encontro_id_componente_id_pk" PRIMARY KEY("encontro_id","componente_id")
);
--> statement-breakpoint
ALTER TABLE "frequencia"."encontros" ADD CONSTRAINT "encontros_criado_por_usuarios_id_fk" FOREIGN KEY ("criado_por") REFERENCES "core"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "frequencia"."presencas" ADD CONSTRAINT "presencas_encontro_id_encontros_id_fk" FOREIGN KEY ("encontro_id") REFERENCES "frequencia"."encontros"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "frequencia"."presencas" ADD CONSTRAINT "presencas_componente_id_componentes_id_fk" FOREIGN KEY ("componente_id") REFERENCES "componentes"."componentes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "encontros_data_idx" ON "frequencia"."encontros" USING btree ("data");--> statement-breakpoint
CREATE INDEX "presencas_componente_idx" ON "frequencia"."presencas" USING btree ("componente_id");