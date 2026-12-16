/**
 * Tipos TypeScript para o banco de dados do Desafio Glúteo de Aço
 * Baseados no schema.sql
 */

export type UserRole = 'student' | 'personal';

export type ActivityType =
  | 'workout'
  | 'cardio'
  | 'water'
  | 'manual_deduction'
  | 'manual_addition';

export type ChallengeStatus = 'active' | 'finished';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface Challenge {
  id: string;
  title: string;
  is_active: boolean;
  created_at: string;
}

export interface ChallengeParticipant {
  id: string;
  challenge_id: string;
  student_id: string;
  status: ChallengeStatus;
  finished_at: string | null;
  created_at: string;
}

export interface PointLog {
  id: string;
  participant_id: string;
  activity_type: ActivityType;
  points: number;
  description: string;
  created_by: string;
  created_at: string;
}

/* View challenge_ranking */
export interface RankingEntry {
  participant_id: string;
  student_id: string;
  full_name: string;
  challenge_id: string;
  status: ChallengeStatus;
  finished_at: string | null;
  total_points: number;
  rank_position: number;
}

/* RPC Responses */
export interface RegisterActivityResult {
  success: boolean;
  points: number;
  message: string;
  new_total_points: number;
}

export interface FinishChallengeResult {
  success: boolean;
  message: string;
}

export interface AdjustPointsResult {
  success: boolean;
  message: string;
  new_total_points: number;
}

export interface StudentDashboardData {
  participant_id: string;
  full_name: string;
  status: ChallengeStatus;
  finished_at: string | null;
  total_points: number;
  rank_position: number;
  activities: ActivityRecord[];
}

export interface ActivityRecord {
  id: string;
  activity_type: ActivityType;
  points: number;
  description: string;
  created_at: string;
}

export interface PersonalDashboardEntry {
  participant_id: string;
  student_id: string;
  full_name: string;
  status: ChallengeStatus;
  finished_at: string | null;
  total_points: number;
  rank_position: number;
}

export interface FinalScoreEntry {
  full_name: string;
  total_points: number;
}

/* Auth types */
export interface AuthUser {
  id: string;
  email: string;
  user_metadata: {
    full_name?: string;
    role?: UserRole;
  };
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignUpData {
  email: string;
  password: string;
  full_name: string;
  role?: UserRole;
}