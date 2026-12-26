CREATE SCHEMA "patrimonio";
--> statement-breakpoint
CREATE TYPE "patrimonio"."acao" AS ENUM('PRIMEIRO_RECEBIMENTO', 'SUBSTITUICAO_TEMP_DEFEITO', 'SUBSTITUICAO_TEMP_CONSERTO', 'ENTREGA_CONSERTO', 'RETORNO_CONSERTO', 'SUBSTITUICAO_PERMANENTE', 'DEVOLUCAO_PERMANENTE');--> statement-breakpoint
CREATE TYPE "patrimonio"."categoria" AS ENUM('INSTRUMENTO', 'ESTANTE', 'PASTA', 'FERRAMENTA', 'EQUIPAMENTO');--> statement-breakpoint
CREATE TYPE "patrimonio"."condicao" AS ENUM('BOM', 'PRECISA_CONSERTO', 'SEM_CONDICOES');--> statement-breakpoint
CREATE TYPE "patrimonio"."situacao" AS ENUM('EM_USO', 'DISPONIVEL', 'EM_CONSERTO', 'AGUARDANDO_DEVOLUCAO', 'BAIXADO');--> statement-breakpoint
CREATE TABLE "patrimonio"."itens" (
	"id" serial PRIMARY KEY NOT NULL,
	"codigo" text NOT NULL,
	"categoria" "patrimonio"."categoria" NOT NULL,
	"titulo" text NOT NULL,
	"marca" text,
	"modelo" text,
	"referencia" text,
	"situacao" "patrimonio"."situacao" DEFAULT 'DISPONIVEL' NOT NULL,
	"situacao_desde" date,
	"condicao" "patrimonio"."condicao" DEFAULT 'BOM' NOT NULL,
	"condicao_desde" date,
	"defeitos" text,
	"responsavel_id" integer,
	"sigla" text,
	"estante_id" integer,
	"acessorios" text,
	"observacoes" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "itens_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "patrimonio"."movimentacoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"item_id" integer NOT NULL,
	"acao" "patrimonio"."acao" NOT NULL,
	"data" date NOT NULL,
	"componente_id" integer,
	"registrado_por" integer,
	"registrado_nome" text,
	"observacoes" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "patrimonio"."pasta_componentes" (
	"item_id" integer NOT NULL,
	"componente_id" integer NOT NULL,
	CONSTRAINT "pasta_componentes_item_id_componente_id_pk" PRIMARY KEY("item_id","componente_id")
);
--> statement-breakpoint
ALTER TABLE "patrimonio"."itens" ADD CONSTRAINT "itens_responsavel_id_componentes_id_fk" FOREIGN KEY ("responsavel_id") REFERENCES "componentes"."componentes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patrimonio"."itens" ADD CONSTRAINT "itens_estante_id_itens_id_fk" FOREIGN KEY ("estante_id") REFERENCES "patrimonio"."itens"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patrimonio"."movimentacoes" ADD CONSTRAINT "movimentacoes_item_id_itens_id_fk" FOREIGN KEY ("item_id") REFERENCES "patrimonio"."itens"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patrimonio"."movimentacoes" ADD CONSTRAINT "movimentacoes_componente_id_componentes_id_fk" FOREIGN KEY ("componente_id") REFERENCES "componentes"."componentes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patrimonio"."movimentacoes" ADD CONSTRAINT "movimentacoes_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "core"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patrimonio"."pasta_componentes" ADD CONSTRAINT "pasta_componentes_item_id_itens_id_fk" FOREIGN KEY ("item_id") REFERENCES "patrimonio"."itens"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patrimonio"."pasta_componentes" ADD CONSTRAINT "pasta_componentes_componente_id_componentes_id_fk" FOREIGN KEY ("componente_id") REFERENCES "componentes"."componentes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "itens_categoria_idx" ON "patrimonio"."itens" USING btree ("categoria");--> statement-breakpoint
CREATE INDEX "itens_responsavel_idx" ON "patrimonio"."itens" USING btree ("responsavel_id");--> statement-breakpoint
CREATE INDEX "movimentacoes_item_idx" ON "patrimonio"."movimentacoes" USING btree ("item_id","data");--> statement-breakpoint
CREATE INDEX "movimentacoes_data_idx" ON "patrimonio"."movimentacoes" USING btree ("data");