import type { Prioridade } from '@/modulos/tarefas/schema';
import { nomePrioridade } from '@/modulos/tarefas/quadros';

const COR: Record<Prioridade, string> = {
  ALTA: 'bg-warn-soft! text-warn!',
  MEDIA: 'bg-brand-soft! text-brand-ink!',
  BAIXA: '',
};

export function SeloPrioridade({ p }: { p: Prioridade }) {
  return <span className={`chip h-6 ${COR[p]}`}>{nomePrioridade(p)}</span>;
}
