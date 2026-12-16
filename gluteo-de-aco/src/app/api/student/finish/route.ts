import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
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

    // Chamar RPC finish_challenge
    const { data, error } = await supabase.rpc('finish_challenge');

    if (error) {
      console.error('Finish challenge RPC error:', error);
      return NextResponse.json(
        { error: 'Erro ao finalizar desafio' },
        { status: 500 }
      );
    }

    if (!data || data.length === 0) {
      return NextResponse.json(
        { error: 'Resposta inválida do servidor' },
        { status: 500 }
      );
    }

    return NextResponse.json(data[0]);
  } catch (err) {
    console.error('Finish challenge error:', err);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}