'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PERIODOS } from './filtros';


export function SelectPeriodo({ valor }: { valor: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  return (
    <label className="flex items-center justify-between gap-2.5 text-sm font-semibold">
      Período
      <select
        value={valor}
        onChange={(e) => {
          const p = new URLSearchParams(sp);
          p.set('periodo', e.target.value);
          router.push(`${path}?${p}`, { scroll: false });
        }}
        className="input w-auto! max-lg:w-[60%]! font-normal"
      >
        {PERIODOS.map((p) => (
          <option key={p.v} value={p.v}>{p.r}</option>
        ))}
      </select>
    </label>
  );
}
