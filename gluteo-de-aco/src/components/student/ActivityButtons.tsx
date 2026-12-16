'use client';

import { useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { ActivityType } from '@/lib/supabase/types';

interface ActivityButtonsProps {
  onActivityRegistered: () => void;
  disabled?: boolean;
}

const ACTIVITIES: { type: ActivityType; label: string; points: number; icon: React.ReactNode; description: string }[] = [
  {
    type: 'workout',
    label: 'Treino realizado',
    points: 10,
    description: 'Treino de força concluído',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    type: 'cardio',
    label: 'Cardio realizado',
    points: 5,
    description: 'Atividade cardiovascular concluída',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
      </svg>
    ),
  },
  {
    type: 'water',
    label: 'Meta de água batida',
    points: 2,
    description: 'Consumo diário de água atingido',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
];

export function ActivityButtons({ onActivityRegistered, disabled = false }: ActivityButtonsProps) {
  const { addToast } = useToast();
  const [loadingType, setLoadingType] = useState<ActivityType | null>(null);

  const handleActivity = async (type: ActivityType) => {
    setLoadingType(type);
    try {
      const response = await fetch('/api/student/activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activity_type: type }),
      });

      const data = await response.json();

      if (!response.ok) {
        addToast(data.error || 'Erro ao registrar atividade', 'error');
        return;
      }

      if (data.success) {
        addToast(`Você ganhou ${data.points} pontos`, 'success');
        onActivityRegistered();
      } else {
        addToast(data.message || 'Erro ao registrar atividade', 'error');
      }
    } catch (err) {
      console.error('Activity error:', err);
      addToast('Erro de conexão. Tente novamente.', 'error');
    } finally {
      setLoadingType(null);
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {ACTIVITIES.map((activity) => (
        <button
          key={activity.type}
          onClick={() => handleActivity(activity.type)}
          disabled={disabled || loadingType !== null}
          className={`
            relative group flex flex-col items-center justify-center gap-3
            p-5 rounded-2xl border-2 transition-all duration-200
            bg-surface border-border
            hover:border-primary/50 hover:bg-primary/5
            active:scale-[0.98]
            disabled:opacity-50 disabled:cursor-not-allowed
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-canvas
          `}
          aria-label={`${activity.label} - ${activity.points} pontos`}
        >
          <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 text-primary group-hover:bg-primary/20 transition-colors">
            {activity.icon}
          </div>
          <div className="text-center">
            <p className="font-semibold text-text-primary">{activity.label}</p>
            <p className="text-xs text-text-secondary">{activity.description}</p>
          </div>
          <div className="absolute top-3 right-3 px-2.5 py-1 bg-success/20 text-success text-xs font-semibold rounded-full">
            +{activity.points} pts
          </div>
          {loadingType === activity.type && (
            <div className="absolute inset-0 flex items-center justify-center bg-surface/80 rounded-2xl">
              <svg className="animate-spin w-6 h-6 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
          )}
        </button>
      ))}
    </div>
  );
}