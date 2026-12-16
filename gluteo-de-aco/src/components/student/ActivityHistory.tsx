'use client';

import { ActivityRecord, ActivityType } from '@/lib/supabase/types';
import { Card, CardContent } from '@/components/ui/Card';

interface ActivityHistoryProps {
  activities: ActivityRecord[];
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

export function ActivityHistory({ activities }: ActivityHistoryProps) {
  if (activities.length === 0) {
    return (
      <Card variant="default" padding="md">
        <CardContent className="py-12 text-center">
          <svg className="w-12 h-12 mx-auto text-border mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          <p className="text-text-secondary">Nenhuma atividade registrada ainda</p>
          <p className="text-xs text-text-secondary mt-1">Suas atividades aparecerão aqui conforme você for marcando</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card variant="default" padding="none">
      <div className="divide-y divide-border">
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
    </Card>
  );
}

import React from 'react';