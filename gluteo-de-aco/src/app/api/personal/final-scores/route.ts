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

    // Chamar RPC get_final_scores
    const { data, error } = await supabase.rpc('get_final_scores');

    if (error) {
      console.error('Final scores RPC error:', error);
      return NextResponse.json(
        { error: 'Erro ao buscar pontuações finais' },
        { status: 500 }
      );
    }

    // Se data for vazio, significa que nem todas as alunas finalizaram
    if (!data || data.length === 0) {
      return NextResponse.json(
        { error: 'Nem todas as alunas finalizaram o desafio', notAllFinished: true },
        { status: 400 }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('Final scores error:', err);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}