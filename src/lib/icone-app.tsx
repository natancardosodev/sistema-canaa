import { ImageResponse } from 'next/og';

/** Ícone do app (casa da marca em branco sobre o azul). `maskable` ocupa a área toda, com folga para o recorte. */
export function iconeApp(tamanho: number, { maskable = false, cantos = true } = {}) {
  const desenho = Math.round(tamanho * (maskable ? 0.5 : 0.62));
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#2b3a9f',
          borderRadius: maskable || !cantos ? 0 : Math.round(tamanho * 0.22),
        }}
      >
        <svg width={desenho} height={desenho} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 21V10l8-6 8 6v11" />
          <path d="M12 9v7M9.5 11.5h5" />
        </svg>
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}
