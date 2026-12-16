'use client';

import { useState, useCallback } from 'react';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ActivityRecord, ActivityType } from '@/lib/supabase/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

interface StudentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: {
    participant_id: string;
    full_name: string;
    status: 'active' | 'finished';
    total_points: number;
    rank_position: number;
  };
  activities: ActivityRecord[];
  onPointsAdjusted: () => void;
}

const ACTIVITY_LABELS: Record<ActivityType, { label: string; color: string; icon: React.ReactNode }> = {
  workout: {
    label: 'Treino realizado',
    color: 'text-primary',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  cardio: {
    label: 'Cardio realizado',
    color: 'text-primary',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
      </svg>
    ),
  },
  water: {
    label: 'Meta de água batida',
    color: 'text-primary',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  manual_deduction: {
    label: 'Redução manual (Personal)',
    color: 'text-alert',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    ),
  },
  manual_addition: {
    label: 'Adição manual (Personal)',
    color: 'text-success',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
      </svg>
    ),
  },
};

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getPointsColor(points: number): string {
  if (points > 0) return 'text-success';
  if (points < 0) return 'text-alert';
  return 'text-text-secondary';
}

export function StudentDetailModal({
  isOpen,
  onClose,
  student,
  activities,
  onPointsAdjusted,
}: StudentDetailModalProps) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [adjustType, setAdjustType] = useState<'manual_addition' | 'manual_deduction'>('manual_deduction');
  const [adjustPoints, setAdjustPoints] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const handleAdjustPoints = async () => {
    const pointsValue = parseInt(adjustPoints, 10);
    if (isNaN(pointsValue) || pointsValue === 0) {
      addToast('Informe um valor válido de pontos', 'error');
      return;
    }
    if (!adjustReason.trim()) {
      addToast('Justificativa é obrigatória', 'error');
      return;
    }

    // Para dedução, o valor deve ser negativo
    const finalPoints = adjustType === 'manual_deduction' ? -Math.abs(pointsValue) : Math.abs(pointsValue);

    setLoading(true);
    try {
      const response = await fetch('/api/personal/adjust-points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participant_id: student.participant_id,
          points: finalPoints,
          reason: adjustReason.trim(),
          type: adjustType,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        addToast(data.error || 'Erro ao ajustar pontos', 'error');
        return;
      }

      if (data.success) {
        addToast('Pontos ajustados com sucesso!', 'success');
        setAdjustPoints('');
        setAdjustReason('');
        onPointsAdjusted();
      } else {
        addToast(data.message || 'Erro ao ajustar pontos', 'error');
      }
    } catch (err) {
      console.error('Adjust points error:', err);
      addToast('Erro de conexão. Tente novamente.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={student.full_name}
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full px-6 py-4 border-t border-border bg-canvas/50">
          <span className="text-sm text-text-secondary">
            Total: <span className="font-bold text-text-primary">{student.total_points} pts</span>
            {' | '}
            Rank: <span className="font-bold text-primary">#{student.rank_position}</span>
            {' | '}
            <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
              student.status === 'active'
                ? 'bg-primary/20 text-primary'
                : 'bg-success/20 text-success'
            }`}>
              {student.status === 'active' ? 'Ativa' : 'Encerrada'}
            </span>
          </span>
        </div>
      }
    >
      {/* Adjust Points Form */}
      <Card variant="default" padding="md" className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Ajuste Manual de Pontos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="adjustType"
                value="manual_deduction"
                checked={adjustType === 'manual_deduction'}
                onChange={() => setAdjustType('manual_deduction')}
                className="w-4 h-4 text-alert border-border focus:ring-alert"
              />
              <span className="text-text-primary font-medium">Reduzir pontos (dedução)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="adjustType"
                value="manual_addition"
                checked={adjustType === 'manual_addition'}
                onChange={() => setAdjustType('manual_addition')}
                className="w-4 h-4 text-success border-border focus:ring-success"
              />
              <span className="text-text-primary font-medium">Adicionar pontos (bonificação)</span>
            </label>
          </div>
          <Input
            label="Pontos"
            type="number"
            placeholder="Ex: 10"
            value={adjustPoints}
            onChange={(e) => setAdjustPoints(e.target.value)}
            required
            helperText={adjustType === 'manual_deduction' ? 'Será aplicado como valor negativo' : 'Será aplicado como valor positivo'}
          />
          <Input
            label="Justificativa"
            type="text"
            placeholder="Ex: Atividade não comprovada / Treino extra realizado"
            value={adjustReason}
            onChange={(e) => setAdjustReason(e.target.value)}
            required
            helperText="Obrigatório para transparência no extrato da aluna"
          />
          <Button
            variant={adjustType === 'manual_deduction' ? 'alert' : 'success'}
            size="lg"
            fullWidth
            onClick={handleAdjustPoints}
            loading={loading}
          >
            {adjustType === 'manual_deduction' ? 'Aplicar Redução' : 'Aplicar Adição'}
          </Button>
        </CardContent>
      </Card>

      {/* Activity History */}
      <Card variant="default" padding="none">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Histórico Completo de Atividades</CardTitle>
            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-border text-text-secondary">
              {activities.length} registro{activities.length !== 1 ? 's' : ''}
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {activities.length === 0 ? (
            <div className="p-8 text-center">
              <svg className="w-12 h-12 mx-auto text-border mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              <p className="text-text-secondary">Nenhuma atividade registrada</p>
            </div>
          ) : (
            <div className="divide-y divide-border max-h-96 overflow-y-auto">
              {activities.map((activity) => {
                const info = ACTIVITY_LABELS[activity.activity_type];
                const pointsColor = getPointsColor(activity.points);
                const pointsPrefix = activity.points > 0 ? '+' : '';

                return (
                  <div key={activity.id} className="px-6 py-4 hover:bg-canvas/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className={`flex-shrink-0 w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center ${info.color}`}>
                        {info.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-medium text-text-primary truncate">{info.label}</p>
                          <span className={`font-semibold text-sm ${pointsColor} flex-shrink-0`}>
                            {pointsPrefix}{activity.points} pts
                          </span>
                        </div>
                        {activity.description !== info.label && (
                          <p className="mt-1 text-sm text-text-secondary">{activity.description}</p>
                        )}
                        <p className="mt-1.5 text-xs text-text-secondary">{formatDate(activity.created_at)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </Modal>
  );
}

import React from 'react';