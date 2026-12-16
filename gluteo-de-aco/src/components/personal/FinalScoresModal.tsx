'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

interface FinalScoresModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FinalScoreEntry {
  full_name: string;
  total_points: number;
}

export function FinalScoresModal({ isOpen, onClose }: FinalScoresModalProps) {
  const { addToast } = useToast();
  const [scores, setScores] = useState<FinalScoreEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchFinalScores();
    }
  }, [isOpen]);

  const fetchFinalScores = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/personal/final-scores');
      const data = await response.json();

      if (!response.ok) {
        if (data.notAllFinished) {
          setError('Nem todas as alunas finalizaram o desafio. A tabela de pontuações finais só pode ser gerada quando 100% das participantes tiverem encerrado.');
        } else {
          setError(data.error || 'Erro ao buscar pontuações finais');
        }
        return;
      }

      setScores(data);
    } catch (err) {
      console.error('Fetch final scores error:', err);
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopy = () => {
    const text = scores
      .map((s, i) => `${i + 1}. ${s.full_name} - ${s.total_points} pts`)
      .join('\n');
    navigator.clipboard.writeText(text);
    addToast('Tabela copiada para a área de transferência!', 'success');
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pontuações Finais"
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full px-6 py-4 border-t border-border bg-canvas/50">
          {scores.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={handleCopy}>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copiar
              </Button>
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Imprimir
              </Button>
            </>
          )}
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-10 w-10 border-3 border-primary border-t-transparent" aria-label="Carregando" />
        </div>
      ) : error ? (
        <Card variant="default" padding="lg" className="border-alert/50 bg-alert/5 text-center">
          <CardContent>
            <svg className="w-12 h-12 mx-auto text-alert mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-alert font-medium mb-2">Não foi possível gerar a tabela</p>
            <p className="text-text-secondary text-sm">{error}</p>
          </CardContent>
        </Card>
      ) : scores.length === 0 ? (
        <Card variant="default" padding="lg" className="text-center">
          <CardContent>
            <svg className="w-12 h-12 mx-auto text-border mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            <p className="text-text-secondary">Nenhum dado disponível</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card variant="default" padding="md" className="mb-4">
            <CardContent className="text-center">
              <p className="text-sm text-text-secondary">
                Desafio: <span className="font-semibold text-text-primary">Glúteo de Aço — Segunda Edição</span>
              </p>
              <p className="text-xs text-text-secondary mt-1">
                Total de participantes: <span className="font-semibold text-text-primary">{scores.length}</span>
              </p>
            </CardContent>
          </Card>

          <Card variant="default" padding="none" className="max-h-96 overflow-y-auto">
            <div className="overflow-x-auto">
              <table className="w-full" role="table">
                <thead>
                  <tr className="bg-canvas/50 border-b border-border">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider w-12">Pos.</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-text-secondary uppercase tracking-wider">Aluna</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-text-secondary uppercase tracking-wider w-32">Pontuação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {scores.map((entry, index) => {
                    const position = index + 1;
                    const isTop3 = position <= 3;
                    const rowColor = isTop3 ? 'bg-primary/5' : '';
                    const medalColor = position === 1 ? 'text-yellow-400' : position === 2 ? 'text-gray-400' : position === 3 ? 'text-amber-700' : 'text-text-secondary';

                    return (
                      <tr key={entry.full_name} className={`${rowColor} hover:bg-canvas/50 transition-colors`}>
                        <td className="px-4 py-3 font-medium {medalColor}">
                          {position === 1 && <span className="flex items-center gap-1"><svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg> {position}</span>}
                          {position === 2 && <span className="flex items-center gap-1"><svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg> {position}</span>}
                          {position === 3 && <span className="flex items-center gap-1"><svg className="w-5 h-5 text-amber-700" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg> {position}</span>}
                          {position > 3 && <span>#{position}</span>}
                        </td>
                        <td className="px-4 py-3 font-medium text-text-primary {isTop3 ? 'text-primary' : ''}">{entry.full_name}</td>
                        <td className="px-4 py-3 text-right font-bold text-lg text-text-primary">{entry.total_points} pts</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card variant="default" padding="md" className="mt-4 text-center">
            <CardContent>
              <p className="text-xs text-text-secondary">
                Tabela gerada em {new Date().toLocaleString('pt-BR')}. Ordem decrescente de pontuação.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </Modal>
  );
}