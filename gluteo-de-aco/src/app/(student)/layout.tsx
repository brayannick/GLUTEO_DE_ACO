import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

// Força renderização dinâmica para evitar erro de build sem env vars
export const dynamic = 'force-dynamic';

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/dashboard');
  }

  // Verificar se é aluna
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'student') {
    redirect('/personal');
  }

  return <>{children}</>;
}