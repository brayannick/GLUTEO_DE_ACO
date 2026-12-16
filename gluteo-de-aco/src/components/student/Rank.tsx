'use client';

import { RankingEntry } from '@/lib/supabase/types';
import { Card } from '@/components/ui/Card';
import type { ReactNode } from 'react';

interface RankProps {
  ranking: RankingEntry[];
  currentUserId: string;
}

function getMedal(position: number): ReactNode {
  switch (position) {
    case 1:
      return (
        <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      );
    case 2:
      return (
        <svg className="w-6 h-6 text-gray-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      );
    case 3:
      return (
        <svg className="w-6 h-6 text-amber-700" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      );
    default:
      return (
        <span className="w-6 h-6 flex items-center justify-center text-text-secondary font-medium text-sm">
          #{position}
        </span>
      );
  }
}

export function Rank({ ranking, currentUserId }: RankProps) {
  return (
    <Card variant="default" padding="none">
      <div className="px-6 py-4 border-b border-border">
        <h3 className="font-semibold text-text-primary">Ranking</h3>
      </div>
      <div className="divide-y divide-border">
        {ranking.map((entry) => {
          const isCurrentUser = entry.student_id === currentUserId;

          return (
            <div
              key={entry.participant_id}
              className={`px-6 py-3 flex items-center gap-3 transition-colors ${
                isCurrentUser ? 'bg-primary/5' : 'hover:bg-canvas/50'
              }`}
            >
              <div className="w-10 flex-shrink-0">{getMedal(entry.rank_position)}</div>
              <div className="flex-1 min-w-0">
                <p className={`font-medium truncate ${isCurrentUser ? 'text-primary' : 'text-text-primary'}`}>
                  {entry.full_name} {isCurrentUser && <span className="ml-2 text-xs text-primary font-medium">(Você)</span>}
                </p>
                <p className="text-xs text-text-secondary">
                  {entry.status === 'finished' ? 'Desafio encerrado' : 'Ativa no desafio'}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-lg text-text-primary">{entry.total_points} pts</p>
                <p className="text-xs text-text-secondary">Total</p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}