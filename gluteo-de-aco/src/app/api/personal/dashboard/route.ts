import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createClient();

    // Verificar autenticação
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    // Verificar se é personal
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'personal') {
      return NextResponse.json(
        { error: 'Acesso negado: apenas personal' },
        { status: 403 }
      );
    }

    // Chamar RPC get_personal_dashboard
    const { data, error } = await supabase.rpc('get_personal_dashboard');

    if (error) {
      console.error('Personal dashboard RPC error:', error);
      return NextResponse.json(
        { error: 'Erro ao carregar painel do personal' },
        { status: 500 }
      );
    }

    return NextResponse.json(data || []);
  } catch (err) {
    console.error('Personal dashboard error:', err);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}