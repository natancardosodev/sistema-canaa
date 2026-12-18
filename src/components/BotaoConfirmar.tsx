'use client';

export function BotaoConfirmar({ mensagem, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { mensagem: string }) {
  return (
    <button
      {...props}
      onClick={(e) => {
        if (!confirm(mensagem)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
