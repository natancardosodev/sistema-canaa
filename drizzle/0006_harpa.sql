CREATE TYPE "repertorio"."estilo_harpa" AS ENUM('JOVEM', 'GERAL', 'CRIANCAS', 'OUTRO');--> statement-breakpoint
CREATE TABLE "repertorio"."harpa" (
	"id" serial PRIMARY KEY NOT NULL,
	"numero" integer NOT NULL,
	"nome" text NOT NULL,
	"repeticoes" integer,
	"tonalidade" text,
	"estilo" "repertorio"."estilo_harpa",
	"estilo_outro" text,
	"cantores" text[] DEFAULT '{}'::text[] NOT NULL,
	"cantores_outros" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "harpa_numero_unique" UNIQUE("numero")
);
