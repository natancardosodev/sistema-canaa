CREATE SCHEMA "componentes";
--> statement-breakpoint
CREATE TYPE "componentes"."situacao" AS ENUM('INTEGRANTE', 'ALUNO', 'MAESTRO', 'AFASTADO');--> statement-breakpoint
CREATE TABLE "componentes"."componente_instrumentos" (
	"componente_id" integer NOT NULL,
	"instrumento" text NOT NULL,
	"principal" boolean DEFAULT false NOT NULL,
	"desde" date,
	CONSTRAINT "componente_instrumentos_componente_id_instrumento_pk" PRIMARY KEY("componente_id","instrumento")
);
--> statement-breakpoint
CREATE TABLE "componentes"."componentes" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"nome_curto" text,
	"nascimento" date,
	"situacao" "componentes"."situacao" DEFAULT 'INTEGRANTE' NOT NULL,
	"entrada" date,
	"entrada_so_ano" boolean DEFAULT false NOT NULL,
	"camisa" text,
	"telefone1" text,
	"telefone2" text,
	"email" text,
	"cpf" text,
	"rg" text,
	"endereco" text,
	"complemento" text,
	"bairro" text,
	"responsavel_nome" text,
	"responsavel_telefone" text,
	"responsavel_cpf" text,
	"instrumento_da_igreja" boolean DEFAULT false NOT NULL,
	"instrumento_descricao" text,
	"observacoes" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "componentes"."componente_instrumentos" ADD CONSTRAINT "componente_instrumentos_componente_id_componentes_id_fk" FOREIGN KEY ("componente_id") REFERENCES "componentes"."componentes"("id") ON DELETE cascade ON UPDATE no action;