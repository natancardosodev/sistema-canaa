import { IconHome } from '@/components/icons';
import { Icone } from '@/components/Icone';
import type { IconeId } from '@/modulos';

export function BrandMark({ size = 40, icone }: { size?: number; icone?: IconeId }) {
  const s = Math.round(size * 0.55);
  return (
    <span className="flex shrink-0 items-center justify-center rounded-[10px] bg-brand text-white" style={{ width: size, height: size }}>
      {icone ? <Icone id={icone} size={s} /> : <IconHome size={s} />}
    </span>
  );
}

export function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <BrandMark />
      <div>
        <div className="font-display text-lg font-bold">Sistema Canaã</div>
        <div className="text-[13px] text-night-muted">ADCR Sede</div>
      </div>
    </div>
  );
}
