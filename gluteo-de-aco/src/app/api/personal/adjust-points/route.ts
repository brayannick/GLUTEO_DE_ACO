import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { participant_id, points, reason, type } = await request.json();

    if (!participant_id || !points || !reason || !type) {
      return NextResponse.json(
        { error: 'Todos os campos são obrigatórios' },
        { status: 400 }
      );
    }

    if (!['manual_addition', 'manual_deduction'].includes(type)) {
      return NextResponse.json(
        { error: 'Tipo de ajuste inválido' },
        { status: 400 }
      );
    }

    if (points === 0) {
      return NextResponse.json(
        { error: 'Valor de pontos deve ser diferente de zero' },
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

    // Chamar RPC personal_adjust_points
    const { data, error } = await supabase.rpc('personal_adjust_points', {
      p_participant_id: participant_id,
      p_points: points,
      p_reason: reason,
      p_type: type,
    });

    if (error) {
      console.error('Adjust points RPC error:', error);
      return NextResponse.json(
        { error: 'Erro ao ajustar pontos' },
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
    console.error('Adjust points error:', err);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}