import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ participantId: string }> }
) {
  try {
    const { participantId } = await params;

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

    // Verificar se o participante existe e está no desafio ativo
    const { data: participant, error: participantError } = await supabase
      .from('challenge_participants')
      .select('id, student_id, challenge_id, status')
      .eq('id', participantId)
      .single();

    if (participantError || !participant) {
      return NextResponse.json(
        { error: 'Participante não encontrado' },
        { status: 404 }
      );
    }

    // Verificar se o desafio está ativo
    const { data: challenge } = await supabase
      .from('challenges')
      .select('is_active')
      .eq('id', participant.challenge_id)
      .single();

    if (!challenge || !challenge.is_active) {
      return NextResponse.json(
        { error: 'Desafio não ativo' },
        { status: 400 }
      );
    }

    // Buscar atividades do participante
    const { data: activities, error: activitiesError } = await supabase
      .from('point_logs')
      .select('id, activity_type, points, description, created_at, created_by')
      .eq('participant_id', participantId)
      .order('created_at', { ascending: false });

    if (activitiesError) {
      console.error('Fetch activities error:', activitiesError);
      return NextResponse.json(
        { error: 'Erro ao buscar atividades' },
        { status: 500 }
      );
    }

    return NextResponse.json({ activities: activities || [] });
  } catch (err) {
    console.error('Student activities error:', err);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}