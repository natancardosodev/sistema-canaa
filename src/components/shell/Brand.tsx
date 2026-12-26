import Image from 'next/image';
import { Icone } from '@/components/Icone';
import type { IconeId } from '@/modulos';

export function BrandMark({ size = 40, icone }: { size?: number; icone?: IconeId }) {
  const s = Math.round(size * 0.55);
  return (
    icone ? (
      <span className="flex shrink-0 items-center justify-center rounded-[10px] bg-brand text-white" style={{ width: size, height: size }}>
        <Icone id={icone} size={s} />
      </span>
    ) : (
      // Sem ícone de funcionalidade: o logotipo da banda.
      <Image src="/icone-192.png" alt="" width={size} height={size} className="shrink-0 rounded-[10px]" priority />
    )
  );
}

export function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <BrandMark />
      <div>
        <div className="font-display text-lg font-semibold">Sistema Canaã</div>
        <div className="text-[13px] text-muted">ADCR Sede</div>
      </div>
    </div>
  );
}
