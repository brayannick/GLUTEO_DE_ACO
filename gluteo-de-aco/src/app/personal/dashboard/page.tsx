'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { PersonalDashboardEntry, ActivityRecord } from '@/lib/supabase/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ToastProvider, useToast } from '@/components/ui/Toast';
import { StudentDetailModal, FinalScoresModal } from '@/components/personal';

interface StudentWithActivities extends PersonalDashboardEntry {
  activities?: ActivityRecord[];
}

function PersonalDashboardContent() {
  const router = useRouter();
  const { addToast } = useToast();
  const [students, setStudents] = useState<StudentWithActivities[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<StudentWithActivities | null>(null);
  const [showStudentDetail, setShowStudentDetail] = useState(false);
  const [showFinalScores, setShowFinalScores] = useState(false);
  const [finalScoresLoading, setFinalScoresLoading] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      const response = await fetch('/api/personal/dashboard');
      if (response.status === 401) {
        router.push('/login?redirect=/personal/dashboard');
        return;
      }
      if (response.status === 403) {
        router.push('/dashboard');
        return;
      }
      if (!response.ok) {
        const data = await response.json();
        addToast(data.error || 'Erro ao carregar painel', 'error');
        return;
      }
      const data = await response.json();
      setStudents(data);
    } catch (err) {
      console.error('Fetch dashboard error:', err);
      addToast('Erro de conexão. Recarregue a página.', 'error');
    } finally {
      setLoading(false);
    }
  }, [router, addToast]);

  const fetchStudentActivities = useCallback(async (participantId: string) => {
    try {
      const response = await fetch(`/api/personal/student/${participantId}`);
      if (!response.ok) return;
      const data = await response.json();
      return data.activities || [];
    } catch {
      return [];
    }
  }, []);

  const handleStudentClick = useCallback(async (student: StudentWithActivities) => {
    setSelectedStudent(student);
    setShowStudentDetail(true);
    // Fetch activities for this student
    const activities = await fetchStudentActivities(student.participant_id);
    setStudents(prev => prev.map(s =>
      s.participant_id === student.participant_id ? { ...s, activities } : s
    ));
  }, [fetchStudentActivities]);

  const handlePointsAdjusted = useCallback(() => {
    fetchDashboard();
    // Also refresh the selected student's activities
    if (selectedStudent) {
      fetchStudentActivities(selectedStudent.participant_id).then(activities => {
        setStudents(prev => prev.map(s =>
          s.participant_id === selectedStudent.participant_id ? { ...s, activities } : s
        ));
      });
    }
  }, [fetchDashboard, fetchStudentActivities, selectedStudent]);

  const handleLogout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }, [router]);

  const allFinished = students.length > 0 && students.every(s => s.status === 'finished');
  const someActive = students.some(s => s.status === 'active');

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-3 border-primary border-t-transparent" aria-label="Carregando" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur-sm border-b border-border">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-text-primary">Painel do Personal</h1>
            <p className="text-xs text-text-secondary">Glúteo de Aço — Segunda Edição</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard')}>
              Ver como aluna
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card variant="elevated" padding="lg">
            <CardContent>
              <p className="text-text-secondary text-sm">Total de Alunas</p>
              <p className="text-3xl font-bold text-text-primary mt-1">{students.length}</p>
            </CardContent>
          </Card>
          <Card variant="elevated" padding="lg">
            <CardContent>
              <p className="text-text-secondary text-sm">Ativas</p>
              <p className="text-3xl font-bold text-primary mt-1">
                {students.filter((s) => s.status === 'active').length}
              </p>
            </CardContent>
          </Card>
          <Card variant="elevated" padding="lg">
            <CardContent>
              <p className="text-text-secondary text-sm">Finalizadas</p>
              <p className="text-3xl font-bold text-success mt-1">
                {students.filter((s) => s.status === 'finished').length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Students List */}
        <Card variant="default" padding="none">
          <CardHeader className="px-6 py-4 border-b border-border">
            <div className="flex items-center justify-between">
              <CardTitle>Alunas Participantes</CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant={allFinished ? 'success' : 'outline'}
                  size="sm"
                  disabled={someActive}
                  onClick={() => setShowFinalScores(true)}
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Pontuações Finais
                </Button>
                {someActive && (
                  <span className="text-xs text-text-secondary px-2 py-1 bg-alert/10 text-alert rounded-full">
                    {students.filter(s => s.status === 'active').length} ativa(s)
                  </span>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {students.length === 0 ? (
              <div className="p-12 text-center">
                <svg className="w-16 h-16 mx-auto text-border mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <p className="text-text-secondary">Nenhuma aluna cadastrada ainda</p>
                <p className="text-xs text-text-secondary mt-1">Cadastre alunas para começar o desafio</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {students.map((student) => (
                  <div
                    key={student.participant_id}
                    className="px-6 py-4 hover:bg-canvas/50 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                    onClick={() => handleStudentClick(student)}
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 text-primary font-semibold">
                        {student.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-text-primary truncate">{student.full_name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                            student.status === 'active'
                              ? 'bg-primary/20 text-primary'
                              : 'bg-success/20 text-success'
                          }`}>
                            {student.status === 'active' ? 'Ativa' : 'Encerrada'}
                          </span>
                          <span className="text-xs text-text-secondary">#{student.rank_position}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-xl text-text-primary">{student.total_points} pts</p>
                      <p className="text-xs text-text-secondary">Total</p>
                    </div>
                    <svg className="w-5 h-5 text-border flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
                    </svg>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Student Detail Modal */}
        <StudentDetailModal
          isOpen={showStudentDetail}
          onClose={() => {
            setShowStudentDetail(false);
            setSelectedStudent(null);
          }}
          student={selectedStudent!}
          activities={selectedStudent?.activities || []}
          onPointsAdjusted={handlePointsAdjusted}
        />

        {/* Final Scores Modal */}
        <FinalScoresModal
          isOpen={showFinalScores}
          onClose={() => setShowFinalScores(false)}
        />
      </main>
    </div>
  );
}

export default function PersonalDashboardPage() {
  return (
    <ToastProvider>
      <PersonalDashboardContent />
    </ToastProvider>
  );
}