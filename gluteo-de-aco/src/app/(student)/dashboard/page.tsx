'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { StudentDashboardData } from '@/lib/supabase/types';
import { ActivityButtons } from '@/components/student/ActivityButtons';
import { ActivityHistory } from '@/components/student/ActivityHistory';
import { Rank } from '@/components/student/Rank';
import { FinishChallengeModal } from '@/components/student/FinishChallengeModal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ToastProvider, useToast } from '@/components/ui/Toast';

function StudentDashboardContent() {
  const router = useRouter();
  const { addToast } = useToast();
  const [dashboard, setDashboard] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFinishModal, setShowFinishModal] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      const response = await fetch('/api/student/dashboard');
      if (response.status === 401) {
        router.push('/login');
        return;
      }
      if (response.status === 403) {
        router.push('/personal');
        return;
      }
      if (!response.ok) {
        const data = await response.json();
        addToast(data.error || 'Erro ao carregar painel', 'error');
        return;
      }
      const data = await response.json();
      setDashboard(data);
    } catch (err) {
      console.error('Fetch dashboard error:', err);
      addToast('Erro de conexão. Recarregue a página.', 'error');
    } finally {
      setLoading(false);
    }
  }, [router, addToast]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetchDashboard updates state asynchronously after fetch
    fetchDashboard();
  }, [fetchDashboard]);

  const handleActivityRegistered = useCallback(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleFinishChallenge = useCallback(() => {
    fetchDashboard();
    setShowFinishModal(false);
  }, [fetchDashboard]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-3 border-primary border-t-transparent" aria-label="Carregando" />
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <Card variant="elevated" padding="lg" className="max-w-md w-full text-center">
          <svg className="w-16 h-16 mx-auto text-border mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h2 className="text-xl font-semibold mb-2">Nenhum desafio ativo</h2>
          <p className="text-text-secondary mb-6">Você não está participando de nenhum desafio no momento.</p>
          <Button variant="primary" onClick={() => router.push('/login')}>
            Voltar ao Login
          </Button>
        </Card>
      </div>
    );
  }

  const { total_points, rank_position, full_name, status, activities, finished_at } = dashboard;
  const isFinished = status === 'finished';

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur-sm border-b border-border">
        <div className="mx-auto max-w-2xl px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-text-primary">Desafio Glúteo de Aço</h1>
            <p className="text-xs text-text-secondary">Segunda Edição</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-text-primary">{full_name}</p>
            <p className="text-xs text-text-secondary">#{rank_position} no ranking</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        {/* Points Card */}
        <Card variant="elevated" padding="lg" className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent" aria-hidden="true" />
          <div className="relative flex items-center justify-between gap-4">
            <div>
              <p className="text-text-secondary text-sm mb-1">Pontuação Total</p>
              <p className="text-4xl font-bold text-text-primary tracking-tight">{total_points}</p>
              <p className="text-sm text-success mt-1">#{rank_position} no ranking geral</p>
            </div>
            <div className="flex-shrink-0 w-24 h-24 rounded-2xl bg-primary/10 flex items-center justify-center">
              <svg className="w-12 h-12 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
          </div>
        </Card>

        {/* Status Banner - Finished */}
        {isFinished && (
          <Card variant="default" padding="md" className="border-success/50 bg-success/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-success/20 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-success">Desafio Encerrado</p>
                <p className="text-sm text-text-secondary">
                  Você finalizou sua participação em {finished_at ? new Date(finished_at).toLocaleDateString('pt-BR') : 'data não disponível'}.
                  Não é mais possível registrar novas atividades.
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Activity Buttons */}
        {!isFinished && (
          <Card variant="default" padding="md">
            <CardHeader>
              <CardTitle>Registrar Atividade</CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityButtons onActivityRegistered={handleActivityRegistered} disabled={isFinished} />
            </CardContent>
          </Card>
        )}

        {/* Activity History */}
        <Card variant="default" padding="md">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Histórico de Atividades</CardTitle>
              <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-border text-text-secondary">
                {activities.length} registro{activities.length !== 1 ? 's' : ''}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <ActivityHistory activities={activities} />
          </CardContent>
        </Card>

        {/* Ranking */}
        <Card variant="default" padding="md">
          <CardHeader>
            <CardTitle>Ranking Geral</CardTitle>
          </CardHeader>
          <CardContent>
            <Rank ranking={dashboard.activities.length > 0 ? [{ participant_id: dashboard.participant_id, student_id: '', full_name: dashboard.full_name, challenge_id: '', status: dashboard.status, finished_at: dashboard.finished_at, total_points: dashboard.total_points, rank_position: dashboard.rank_position }] : []} currentUserId={dashboard.participant_id} />
          </CardContent>
        </Card>

        {/* Finish Challenge Button */}
        {!isFinished && (
          <div className="pt-4">
            <Button
              variant="success"
              size="lg"
              fullWidth
              onClick={() => setShowFinishModal(true)}
              className="animate-pulse-soft"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Finalizar Desafio
            </Button>
            <p className="text-center text-xs text-text-secondary mt-3">
              Ao finalizar, você não poderá mais registrar atividades e sua pontuação será consolidada.
            </p>
          </div>
        )}

        {isFinished && (
          <div className="pt-4 text-center">
            <p className="text-text-secondary">
              Sua pontuação final: <span className="font-bold text-text-primary">{total_points} pontos</span>
            </p>
          </div>
        )}
      </main>

      {/* Finish Challenge Modal */}
      <FinishChallengeModal
        isOpen={showFinishModal}
        onClose={() => setShowFinishModal(false)}
        onFinished={handleFinishChallenge}
      />
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <ToastProvider>
      <StudentDashboardContent />
    </ToastProvider>
  );
}