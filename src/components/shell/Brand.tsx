import { IconMusic } from '@/components/icons';

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-[10px] bg-brand text-white"
      style={{ width: size, height: size }}
    >
      <IconMusic size={Math.round(size * 0.55)} />
    </span>
  );
}

export function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <BrandMark />
      <div>
        <div className="font-display text-lg font-bold">Repertório</div>
        <div className="text-[13px] text-night-muted">Canaã</div>
      </div>
    </div>
  );
}
