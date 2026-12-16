'use client';

import { useToast } from '@/components/ui/Toast';
import { ConfirmModal } from '@/components/ui/Modal';

interface FinishChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFinished: () => void;
}

export function FinishChallengeModal({ isOpen, onClose, onFinished }: FinishChallengeModalProps) {
  const { addToast } = useToast();
  const [loading, setLoading] = React.useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/student/finish', {
        method: 'POST',
      });

      const data = await response.json();

      if (!response.ok) {
        addToast(data.error || 'Erro ao finalizar desafio', 'error');
        setLoading(false);
        return;
      }

      if (data.success) {
        addToast('Desafio finalizado com sucesso!', 'success');
        onFinished();
      } else {
        addToast(data.message || 'Erro ao finalizar desafio', 'error');
      }
    } catch (err) {
      console.error('Finish challenge error:', err);
      addToast('Erro de conexão. Tente novamente.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirm}
      title="Finalizar Desafio"
      message="Deseja finalizar o desafio?"
      confirmText="Finalizar desafio"
      cancelText="Não"
      confirmVariant="success"
      loading={loading}
    />
  );
}

import React from 'react';