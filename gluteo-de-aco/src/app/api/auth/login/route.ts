import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'E-mail e senha são obrigatórios' },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Retornar mensagem de erro real do Supabase para debug
      const errorMessage = error.message.includes('Email not confirmed')
        ? 'E-mail não confirmado. Verifique sua caixa de entrada ou desative "Enable Email Confirmations" no Supabase Auth.'
        : error.message.includes('Invalid login credentials')
        ? 'Credenciais inválidas. Verifique seu e-mail e senha.'
        : error.message;

      return NextResponse.json(
        { error: errorMessage },
        { status: 401 }
      );
    }

    // Verificar se o usuário tem perfil criado
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    if (!profile) {
      return NextResponse.json(
        { error: 'Perfil não encontrado. Entre em contato com o administrador.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      user: {
        id: data.user.id,
        email: data.user.email,
        role: profile.role,
      },
      session: data.session,
    });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}