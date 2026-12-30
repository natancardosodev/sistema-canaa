import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { exigirUsuario, podeAcessar } from '@/core/auth';
import { QUADROS } from '@/modulos/tarefas/quadros';

// /tarefas abre o primeiro quadro que a pessoa pode ver.
async function Ir(): Promise<null> {
  const u = await exigirUsuario();
  const q = QUADROS.find((x) => podeAcessar(u, x.modulo));
  redirect(q ? `/tarefas/${q.slug}` : '/?sem-acesso=tarefas-secretaria');
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Ir />
    </Suspense>
  );
}
