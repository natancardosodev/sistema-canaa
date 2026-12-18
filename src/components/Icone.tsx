import type { IconeId } from '@/modulos';
import { IconCalendar, IconChart, IconCheckList, IconGrid, IconMusic, IconUsers } from './icons';

const MAPA = { music: IconMusic, calendar: IconCalendar, chart: IconChart, check: IconCheckList, users: IconUsers, grid: IconGrid };

/** Ícone pelo id usado no registro de funcionalidades. */
export function Icone({ id, size }: { id: IconeId; size?: number }) {
  const I = MAPA[id];
  return <I size={size} />;
}
