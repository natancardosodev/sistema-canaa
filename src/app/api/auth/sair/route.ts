import { redirect } from 'next/navigation';
import { getSession } from '@/core/session';

export async function POST() {
  const session = await getSession();
  session.destroy();
  redirect('/login');
}
