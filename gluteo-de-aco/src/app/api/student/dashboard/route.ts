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

    // Verificar se é aluna
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'student') {
      return NextResponse.json(
        { error: 'Acesso negado: apenas alunas' },
        { status: 403 }
      );
    }

    // Chamar RPC get_student_dashboard
    const { data, error } = await supabase.rpc('get_student_dashboard');

    if (error) {
      console.error('Dashboard RPC error:', error);
      return NextResponse.json(
        { error: 'Erro ao carregar painel' },
        { status: 500 }
      );
    }

    if (!data || data.length === 0) {
      return NextResponse.json(
        { error: 'Você não está participando de nenhum desafio ativo' },
        { status: 404 }
      );
    }

    return NextResponse.json(data[0]);
  } catch (err) {
    console.error('Dashboard error:', err);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}