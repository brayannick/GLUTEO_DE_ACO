import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { activity_type } = await request.json();

    if (!activity_type) {
      return NextResponse.json(
        { error: 'Tipo de atividade é obrigatório' },
        { status: 400 }
      );
    }

    const validTypes = ['workout', 'cardio', 'water'];
    if (!validTypes.includes(activity_type)) {
      return NextResponse.json(
        { error: 'Tipo de atividade inválido' },
        { status: 400 }
      );
    }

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

    // Chamar RPC register_activity
    const { data, error } = await supabase.rpc('register_activity', {
      p_activity_type: activity_type,
    });

    if (error) {
      console.error('Register activity RPC error:', error);
      return NextResponse.json(
        { error: 'Erro ao registrar atividade' },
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
    console.error('Register activity error:', err);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}