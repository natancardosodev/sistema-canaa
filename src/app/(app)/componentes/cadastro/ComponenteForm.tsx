'use client';

import Link from 'next/link';
import { startTransition, useActionState, useMemo, useState } from 'react';
import { salvarComponente } from '@/modulos/componentes/acoes/componentes';
import { CAMISAS, NAIPES, SITUACOES, idade } from '@/modulos/componentes/constantes';
import { ESTADO_INICIAL, type Estado } from '@/lib/estado';

export type DadosForm = {
  id?: number;
  nome: string;
  nomeCurto: string | null;
  nascimento: string | null;
  situacao: string;
  entrada: string | null;
  entradaSoAno: boolean;
  camisa: string | null;
  telefone1: string | null;
  telefone2: string | null;
  email: string | null;
  cpf: string | null;
  rg: string | null;
  endereco: string | null;
  complemento: string | null;
  bairro: string | null;
  responsavelNome: string | null;
  responsavelTelefone: string | null;
  responsavelCpf: string | null;
  instrumentoDaIgreja: boolean;
  instrumentoDescricao: string | null;
  observacoes: string | null;
  instrumentos: { instrumento: string; principal: boolean; desde: string | null }[];
};

/** (83) 98846-9870 enquanto digita. */
function formatarTelefone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
function formatarCpf(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}

function Erro({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return <p id={id} className="text-sm text-warn">{msg}</p>;
}

function Campo({
  nome,
  rotulo,
  e,
  dica,
  className = '',
  ...input
}: { nome: string; rotulo: string; e: Record<string, string>; dica?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={nome} className="label">{rotulo}</label>
      <input id={nome} name={nome} aria-invalid={!!e[nome]} aria-describedby={e[nome] ? `${nome}-erro` : dica ? `${nome}-dica` : undefined} className="input" {...input} />
      {dica && !e[nome] && <p id={`${nome}-dica`} className="text-sm text-muted">{dica}</p>}
      <Erro id={`${nome}-erro`} msg={e[nome]} />
    </div>
  );
}

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-6 first-of-type:border-0 first-of-type:pt-0">
      <div>
        <h2 className="font-display text-xl font-semibold">{titulo}</h2>
        {descricao && <p className="mt-0.5 text-sm text-muted">{descricao}</p>}
      </div>
      {children}
    </section>
  );
}

export function ComponenteForm({ inicial, hoje }: { inicial: DadosForm | null; hoje: string }) {
  const [estado, acao, enviando] = useActionState(salvarComponente, ESTADO_INICIAL);
  return <Campos inicial={inicial} hoje={hoje} estado={estado} acao={acao} enviando={enviando} />;
}

function Campos({ inicial, hoje, estado, acao, enviando }: { inicial: DadosForm | null; hoje: string; estado: Estado; acao: (f: FormData) => void; enviando: boolean }) {
  const e = estado.erros ?? {};
  const v = (k: keyof DadosForm) => (inicial?.[k] as string | null | undefined) ?? '';

  const [nascimento, setNascimento] = useState(v('nascimento'));
  const [situacao, setSituacao] = useState(inicial?.situacao ?? 'INTEGRANTE');
  const [instrumentos, setInstrumentos] = useState(inicial?.instrumentos ?? []);
  const [daIgreja, setDaIgreja] = useState(inicial?.instrumentoDaIgreja ?? false);
  const [soAno, setSoAno] = useState(inicial?.entradaSoAno ?? false);
  const [camisa, setCamisa] = useState(v('camisa'));
  const [tel, setTel] = useState({ telefone1: v('telefone1'), telefone2: v('telefone2'), responsavelTelefone: v('responsavelTelefone') });
  const [cpfs, setCpfs] = useState({ cpf: v('cpf'), responsavelCpf: v('responsavelCpf') });
  const anos = idade(nascimento || null, hoje);
  const menor = anos !== null && anos < 18;
  const [comResponsavel, setComResponsavel] = useState(!!inicial?.responsavelNome);
  const mostrarResponsavel = menor || comResponsavel;

  const escolhidos = useMemo(() => new Set(instrumentos.map((i) => i.instrumento)), [instrumentos]);
  function alternar(nome: string) {
    setInstrumentos((lista) => {
      if (lista.some((i) => i.instrumento === nome)) {
        const resto = lista.filter((i) => i.instrumento !== nome);
        if (resto.length && !resto.some((i) => i.principal)) resto[0] = { ...resto[0], principal: true };
        return resto;
      }
      return [...lista, { instrumento: nome, principal: lista.length === 0, desde: null }];
    });
  }

  const entradaAno = inicial?.entradaSoAno && inicial.entrada ? inicial.entrada.slice(0, 4) : '';

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(ev) => {
        // Envio manual: com action={...} o React limparia os campos mesmo quando a validação falha.
        ev.preventDefault();
        const dados = new FormData(ev.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      {inicial?.id && <input type="hidden" name="id" value={inicial.id} />}
      <input type="hidden" name="instrumentos" value={JSON.stringify(instrumentos)} />
      <input type="hidden" name="situacao" value={situacao} />
      <input type="hidden" name="camisa" value={camisa} />

      <Secao titulo="Identificação">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nome="nome" rotulo="Nome completo" e={e} defaultValue={v('nome')} autoComplete="off" required className="sm:col-span-2" />
          <Campo nome="nomeCurto" rotulo="Nome curto (opcional)" e={e} defaultValue={v('nomeCurto')} dica="Como a pessoa é chamada. Aparece na chamada e nos cartazes." autoComplete="off" />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="nascimento" className="label">Data de nascimento</label>
            <input id="nascimento" name="nascimento" type="date" max={hoje} value={nascimento} onChange={(ev) => setNascimento(ev.target.value)} aria-invalid={!!e.nascimento} className="input" />
            {anos !== null && <p className="text-sm text-muted">{anos} {anos === 1 ? 'ano' : 'anos'}{menor ? '. Menor de idade: informe o responsável abaixo.' : ''}</p>}
            <Erro id="nascimento-erro" msg={e.nascimento} />
          </div>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-2">Situação na banda</legend>
          <div className="flex flex-wrap gap-2">
            {SITUACOES.map((s) => (
              <button
                key={s.valor}
                type="button"
                aria-pressed={situacao === s.valor}
                onClick={() => setSituacao(s.valor)}
                className={`h-11 cursor-pointer rounded-full border px-4 text-[15px] ${situacao === s.valor ? 'border-link bg-brand-soft font-semibold text-brand-ink' : 'border-field bg-surface hover:bg-subtle'}`}
              >
                {s.rotulo}
              </button>
            ))}
          </div>
          {situacao === 'AFASTADO' && <p className="text-sm text-muted">Afastados não aparecem na chamada nem nos aniversários. O histórico continua.</p>}
        </fieldset>
      </Secao>

      <Secao titulo="Instrumentos" descricao="Marque todos os que a pessoa toca na banda e escolha o principal.">
        <div className="flex flex-col gap-3">
          {NAIPES.map((n) => (
            <div key={n.naipe} className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3">
              <span className="w-24 shrink-0 text-sm text-muted">{n.naipe}</span>
              <div className="flex flex-wrap gap-2">
                {n.instrumentos.map((i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={escolhidos.has(i)}
                    onClick={() => alternar(i)}
                    className={`h-10 cursor-pointer rounded-full border px-3.5 text-[15px] ${escolhidos.has(i) ? 'border-link bg-brand-soft font-semibold text-brand-ink' : 'border-field bg-surface hover:bg-subtle'}`}
                  >
                    {i}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <Erro id="instrumentos-erro" msg={e.instrumentos} />

        {instrumentos.length > 0 && (
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
            {instrumentos.map((i, idx) => (
              <li key={i.instrumento} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-4">
                <span className="flex-1 font-semibold">{i.instrumento}</span>
                <label className="flex min-h-10 cursor-pointer items-center gap-2 text-[15px]">
                  <input
                    type="radio"
                    name="principal"
                    checked={i.principal}
                    onChange={() => setInstrumentos((l) => l.map((x, j) => ({ ...x, principal: j === idx })))}
                    className="size-5 accent-(--prim)"
                  />
                  Principal
                </label>
                <label className="flex items-center gap-2 text-sm text-muted">
                  Toca na banda desde
                  <input
                    type="date"
                    max={hoje}
                    value={i.desde ?? ''}
                    onChange={(ev) => setInstrumentos((l) => l.map((x, j) => (j === idx ? { ...x, desde: ev.target.value || null } : x)))}
                    className="input h-10 w-auto"
                    aria-label={`Desde quando toca ${i.instrumento} na banda`}
                  />
                </label>
              </li>
            ))}
          </ul>
        )}

        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-2">O instrumento principal é da igreja?</legend>
          <div className="flex gap-2">
            {[
              { v: true, r: 'Sim' },
              { v: false, r: 'Não, é pessoal' },
            ].map((o) => (
              <button
                key={o.r}
                type="button"
                aria-pressed={daIgreja === o.v}
                onClick={() => setDaIgreja(o.v)}
                className={`h-11 cursor-pointer rounded-full border px-4 text-[15px] ${daIgreja === o.v ? 'border-link bg-brand-soft font-semibold text-brand-ink' : 'border-field bg-surface hover:bg-subtle'}`}
              >
                {o.r}
              </button>
            ))}
          </div>
          {daIgreja && <input type="hidden" name="instrumentoDaIgreja" value="on" />}
          {daIgreja && (
            <Campo
              nome="instrumentoDescricao"
              rotulo="Marca, modelo e referência"
              e={e}
              defaultValue={v('instrumentoDescricao')}
              placeholder="Ex.: Yamaha YAS-23, ref. 386753A"
              dica="Quando o Patrimônio estiver no sistema, este campo vira a ligação com o item."
            />
          )}
        </fieldset>
      </Secao>

      <Secao titulo="Na banda">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={soAno ? 'entradaAno' : 'entrada'} className="label">Entrada na banda</label>
            {soAno ? (
              <input id="entradaAno" name="entradaAno" type="number" inputMode="numeric" min={1950} max={Number(hoje.slice(0, 4))} defaultValue={entradaAno} placeholder="Ano, ex.: 2019" aria-invalid={!!e.entradaAno} className="input" />
            ) : (
              <input id="entrada" name="entrada" type="date" max={hoje} defaultValue={inicial?.entradaSoAno ? '' : v('entrada')} aria-invalid={!!e.entrada} className="input" />
            )}
            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-muted">
              <input type="checkbox" name="entradaSoAno" checked={soAno} onChange={(ev) => setSoAno(ev.target.checked)} className="size-4 accent-(--prim)" />
              Só sei o ano
            </label>
            <Erro id="entrada-erro" msg={e.entrada ?? e.entradaAno} />
          </div>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="label mb-1.5">Tamanho da camisa</legend>
            <div className="flex flex-wrap gap-1.5">
              {CAMISAS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={camisa === t}
                  onClick={() => setCamisa(camisa === t ? '' : t)}
                  className={`h-10 min-w-11 cursor-pointer rounded-lg border px-2.5 text-[15px] ${camisa === t ? 'border-link bg-brand-soft font-semibold text-brand-ink' : 'border-field bg-surface hover:bg-subtle'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </Secao>

      <Secao titulo="Contato" descricao="Visível só para editores e para o admin geral.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nome="telefone1" rotulo="Telefone (WhatsApp)" e={e} type="tel" inputMode="tel" autoComplete="off" value={tel.telefone1} onChange={(ev) => setTel({ ...tel, telefone1: formatarTelefone(ev.target.value) })} placeholder="(83) 98888-7777" />
          <Campo nome="telefone2" rotulo="Outro telefone (opcional)" e={e} type="tel" inputMode="tel" autoComplete="off" value={tel.telefone2} onChange={(ev) => setTel({ ...tel, telefone2: formatarTelefone(ev.target.value) })} />
          <Campo nome="email" rotulo="E-mail (opcional)" e={e} type="email" inputMode="email" autoComplete="off" defaultValue={v('email')} className="sm:col-span-2" />
        </div>
      </Secao>

      <Secao titulo="Responsável" descricao={menor ? 'Obrigatório para menores de idade.' : 'Para menores de idade ou para quem precisar de um contato a mais.'}>
        {mostrarResponsavel ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo nome="responsavelNome" rotulo="Nome do responsável" e={e} defaultValue={v('responsavelNome')} autoComplete="off" className="sm:col-span-2" />
            <Campo nome="responsavelTelefone" rotulo="Telefone do responsável" e={e} type="tel" inputMode="tel" autoComplete="off" value={tel.responsavelTelefone} onChange={(ev) => setTel({ ...tel, responsavelTelefone: formatarTelefone(ev.target.value) })} />
            <Campo nome="responsavelCpf" rotulo="CPF do responsável" e={e} inputMode="numeric" autoComplete="off" value={cpfs.responsavelCpf} onChange={(ev) => setCpfs({ ...cpfs, responsavelCpf: formatarCpf(ev.target.value) })} />
          </div>
        ) : (
          <button type="button" onClick={() => setComResponsavel(true)} className="link self-start text-[15px]">Adicionar responsável</button>
        )}
      </Secao>

      <Secao titulo="Documentos e endereço" descricao="Visível só para editores e para o admin geral.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo nome="cpf" rotulo="CPF" e={e} inputMode="numeric" autoComplete="off" value={cpfs.cpf} onChange={(ev) => setCpfs({ ...cpfs, cpf: formatarCpf(ev.target.value) })} />
          <Campo nome="rg" rotulo="RG e órgão" e={e} defaultValue={v('rg')} autoComplete="off" placeholder="Ex.: 3.598.562 SSDS/PB" />
          <Campo nome="endereco" rotulo="Endereço" e={e} defaultValue={v('endereco')} autoComplete="off" placeholder="Rua e número" className="sm:col-span-2" />
          <Campo nome="complemento" rotulo="Complemento" e={e} defaultValue={v('complemento')} autoComplete="off" />
          <Campo nome="bairro" rotulo="Bairro" e={e} defaultValue={v('bairro')} autoComplete="off" />
        </div>
      </Secao>

      <Secao titulo="Observações">
        <label htmlFor="observacoes" className="sr-only">Observações</label>
        <textarea id="observacoes" name="observacoes" rows={3} defaultValue={v('observacoes')} className="input h-auto py-2.5" />
      </Secao>

      <div className="sticky bottom-[72px] z-10 -mx-4 flex flex-col gap-2 border-t border-line bg-ground/95 px-4 py-3 backdrop-blur sm:flex-row sm:items-center lg:bottom-0 lg:mx-0 lg:rounded-xl lg:border lg:bg-surface lg:px-4">
        <button type="submit" disabled={enviando} className="btn-primary">{enviando ? 'Salvando…' : inicial?.id ? 'Salvar alterações' : 'Cadastrar componente'}</button>
        <Link href="/componentes/cadastro" className="btn-secondary">Cancelar</Link>
        {estado.erro && <p role="alert" className="text-sm text-warn sm:ml-2">{estado.erro}</p>}
      </div>
    </form>
  );
}
