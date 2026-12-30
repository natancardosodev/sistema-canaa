CREATE SCHEMA "tarefas";
--> statement-breakpoint
CREATE TYPE "tarefas"."coluna" AS ENUM('A_FAZER', 'FAZENDO', 'ANALISE', 'CONCLUIDO');--> statement-breakpoint
CREATE TYPE "tarefas"."prioridade" AS ENUM('BAIXA', 'MEDIA', 'ALTA');--> statement-breakpoint
CREATE TYPE "tarefas"."quadro" AS ENUM('SECRETARIA', 'ARQUIVISTAS', 'MAESTROS');--> statement-breakpoint
CREATE TYPE "tarefas"."tipo_atualizacao" AS ENUM('MENSAGEM', 'EVENTO');--> statement-breakpoint
CREATE TABLE "tarefas"."atualizacoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"card_id" integer NOT NULL,
	"tipo" "tarefas"."tipo_atualizacao" DEFAULT 'MENSAGEM' NOT NULL,
	"texto" text NOT NULL,
	"autor_id" integer,
	"autor_nome" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"editado_em" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "tarefas"."cards" (
	"id" serial PRIMARY KEY NOT NULL,
	"quadro" "tarefas"."quadro" NOT NULL,
	"coluna" "tarefas"."coluna" DEFAULT 'A_FAZER' NOT NULL,
	"ordem" double precision DEFAULT 0 NOT NULL,
	"titulo" text NOT NULL,
	"descricao" text,
	"prioridade" "tarefas"."prioridade" DEFAULT 'MEDIA' NOT NULL,
	"criado_por" integer,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"concluido_em" timestamp with time zone,
	"ultima_mensagem_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tarefas"."checklist" (
	"id" serial PRIMARY KEY NOT NULL,
	"card_id" integer NOT NULL,
	"texto" text NOT NULL,
	"feito" boolean DEFAULT false NOT NULL,
	"ordem" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tarefas"."responsaveis" (
	"id" serial PRIMARY KEY NOT NULL,
	"card_id" integer NOT NULL,
	"usuario_id" integer,
	"componente_id" integer
);
--> statement-breakpoint
ALTER TABLE "tarefas"."atualizacoes" ADD CONSTRAINT "atualizacoes_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "tarefas"."cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefas"."atualizacoes" ADD CONSTRAINT "atualizacoes_autor_id_usuarios_id_fk" FOREIGN KEY ("autor_id") REFERENCES "core"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefas"."cards" ADD CONSTRAINT "cards_criado_por_usuarios_id_fk" FOREIGN KEY ("criado_por") REFERENCES "core"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefas"."checklist" ADD CONSTRAINT "checklist_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "tarefas"."cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefas"."responsaveis" ADD CONSTRAINT "responsaveis_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "tarefas"."cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefas"."responsaveis" ADD CONSTRAINT "responsaveis_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "core"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tarefas"."responsaveis" ADD CONSTRAINT "responsaveis_componente_id_componentes_id_fk" FOREIGN KEY ("componente_id") REFERENCES "componentes"."componentes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "atualizacoes_card_idx" ON "tarefas"."atualizacoes" USING btree ("card_id","criado_em");--> statement-breakpoint
CREATE INDEX "cards_quadro_coluna_idx" ON "tarefas"."cards" USING btree ("quadro","coluna","ordem");--> statement-breakpoint
CREATE INDEX "checklist_card_idx" ON "tarefas"."checklist" USING btree ("card_id");--> statement-breakpoint
CREATE UNIQUE INDEX "resp_usuario_uq" ON "tarefas"."responsaveis" USING btree ("card_id","usuario_id") WHERE "tarefas"."responsaveis"."usuario_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "resp_componente_uq" ON "tarefas"."responsaveis" USING btree ("card_id","componente_id") WHERE "tarefas"."responsaveis"."componente_id" is not null;--> statement-breakpoint
CREATE INDEX "resp_usuario_idx" ON "tarefas"."responsaveis" USING btree ("usuario_id");