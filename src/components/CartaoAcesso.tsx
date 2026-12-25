export function CartaoAcesso({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-ground px-5 py-12">
      <div className="flex w-full max-w-[440px] flex-col items-center gap-6 rounded-[18px] border border-line bg-surface px-6 py-9 text-center sm:px-9 sm:py-11">
        {children}
      </div>
    </main>
  );
}
