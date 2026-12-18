CREATE TYPE "public"."papel" AS ENUM('ADMIN', 'MEMBRO');--> statement-breakpoint
CREATE TYPE "public"."tipo_culto" AS ENUM('DOMINGO', 'SANTA_CEIA', 'CONGRESSO', 'OUTRO');--> statement-breakpoint
CREATE TABLE "apresentacao_musicas" (
	"apresentacao_id" integer NOT NULL,
	"musica_id" integer NOT NULL,
	"ordem" integer NOT NULL,
	CONSTRAINT "apresentacao_musicas_apresentacao_id_musica_id_pk" PRIMARY KEY("apresentacao_id","musica_id")
);
--> statement-breakpoint
CREATE TABLE "apresentacoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"data" date NOT NULL,
	"tipo_culto" "tipo_culto" NOT NULL,
	"tipo_culto_outro" text,
	"link_live" text,
	"observacoes" text,
	"criado_por" integer,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "musicas" (
	"id" serial PRIMARY KEY NOT NULL,
	"numero" integer NOT NULL,
	"nome" text NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "musicas_numero_unique" UNIQUE("numero")
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"nome" text,
	"foto" text,
	"papel" "papel" DEFAULT 'MEMBRO' NOT NULL,
	"ultimo_acesso" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usuarios_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "apresentacao_musicas" ADD CONSTRAINT "apresentacao_musicas_apresentacao_id_apresentacoes_id_fk" FOREIGN KEY ("apresentacao_id") REFERENCES "public"."apresentacoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "apresentacao_musicas" ADD CONSTRAINT "apresentacao_musicas_musica_id_musicas_id_fk" FOREIGN KEY ("musica_id") REFERENCES "public"."musicas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "apresentacoes" ADD CONSTRAINT "apresentacoes_criado_por_usuarios_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "am_musica_idx" ON "apresentacao_musicas" USING btree ("musica_id");--> statement-breakpoint
CREATE INDEX "apresentacoes_data_idx" ON "apresentacoes" USING btree ("data");