-- ============================================================================
-- DESAFIO GLÚTEO DE AÇO — SEGUNDA EDIÇÃO
-- Schema do banco de dados (PostgreSQL / Supabase)
-- ============================================================================

-- 1. Habilitar extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- TABELA: profiles (Usuários do sistema)
-- ============================================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'personal')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índice único parcial: apenas UM personal permitido
CREATE UNIQUE INDEX IF NOT EXISTS unique_personal_role ON profiles (role) WHERE role = 'personal';

-- RLS: profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Política: usuário vê apenas seu próprio perfil
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Política: usuário atualiza apenas seu próprio perfil
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Política: inserção de perfil (trigger de auth lida com isso, mas mantemos para clareza)
-- Permite inserção quando auth.uid() IS NULL (trigger do sistema) OU quando é o próprio usuário
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() IS NULL OR auth.uid() = id);

-- ============================================================================
-- TABELA: challenges (Desafios)
-- ============================================================================
CREATE TABLE IF NOT EXISTS challenges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Inserir desafio atual (idempotente)
INSERT INTO challenges (title) VALUES ('Glúteo de Aço - Segunda Edição (Edição 02)')
ON CONFLICT DO NOTHING;

-- RLS: challenges
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;

-- Todos podem ver desafios ativos
DROP POLICY IF EXISTS "Anyone can view active challenges" ON challenges;
CREATE POLICY "Anyone can view active challenges"
  ON challenges FOR SELECT
  USING (is_active = TRUE);

-- ============================================================================
-- TABELA: challenge_participants (Participação e Status no Desafio)
-- ============================================================================
CREATE TABLE IF NOT EXISTS challenge_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('active', 'finished')) DEFAULT 'active',
  finished_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Uma aluna só pode participar uma vez por desafio
  UNIQUE (challenge_id, student_id)
);

-- RLS: challenge_participants
ALTER TABLE challenge_participants ENABLE ROW LEVEL SECURITY;

-- Aluna vê sua própria participação
DROP POLICY IF EXISTS "Student can view own participation" ON challenge_participants;
CREATE POLICY "Student can view own participation"
  ON challenge_participants FOR SELECT
  USING (
    student_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'personal'
    )
  );

-- Personal vê todas as participações
DROP POLICY IF EXISTS "Personal can view all participations" ON challenge_participants;
CREATE POLICY "Personal can view all participations"
  ON challenge_participants FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'personal'
  ));

-- Inserção: apenas personal pode cadastrar alunas no desafio
-- (Alunas se auto-cadastram via convite/link, mas a criação do registro é controlada)
DROP POLICY IF EXISTS "Personal can insert participants" ON challenge_participants;
CREATE POLICY "Personal can insert participants"
  ON challenge_participants FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'personal'
  ));

-- Atualização de status (finalizar desafio): aluna pode finalizar a própria participação
DROP POLICY IF EXISTS "Student can finish own challenge" ON challenge_participants;
CREATE POLICY "Student can finish own challenge"
  ON challenge_participants FOR UPDATE
  USING (student_id = auth.uid() AND status = 'active')
  WITH CHECK (student_id = auth.uid() AND status = 'finished');

-- ============================================================================
-- TABELA: point_logs (Extrato de Atividades e Pontos)
-- ============================================================================
DO $$ BEGIN
  CREATE TYPE activity_type AS ENUM (
    'workout',           -- Treino realizado (+10)
    'cardio',            -- Cardio realizado (+5)
    'water',             -- Meta de água batida (+2)
    'manual_deduction',  -- Redução manual pelo personal (negativo)
    'manual_addition'    -- Adição manual pelo personal (positivo)
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS point_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  participant_id UUID NOT NULL REFERENCES challenge_participants(id) ON DELETE CASCADE,
  activity_type activity_type NOT NULL,
  points INTEGER NOT NULL,
  description TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS: point_logs
ALTER TABLE point_logs ENABLE ROW LEVEL SECURITY;

-- Aluna vê seus próprios logs
DROP POLICY IF EXISTS "Student can view own point logs" ON point_logs;
CREATE POLICY "Student can view own point logs"
  ON point_logs FOR SELECT
  USING (
    participant_id IN (
      SELECT id FROM challenge_participants WHERE student_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'personal'
    )
  );

-- Personal vê todos os logs
DROP POLICY IF EXISTS "Personal can view all point logs" ON point_logs;
CREATE POLICY "Personal can view all point logs"
  ON point_logs FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'personal'
  ));

-- Aluna insere apenas atividades válidas (workout, cardio, water) e apenas se ativa
-- NOTA: O controle exato de pontos (10, 5, 2) é feito via RPC register_activity
DROP POLICY IF EXISTS "Student can insert valid activities" ON point_logs;
CREATE POLICY "Student can insert valid activities"
  ON point_logs FOR INSERT
  WITH CHECK (
    created_by = auth.uid()
    AND activity_type IN ('workout', 'cardio', 'water')
    AND participant_id IN (
      SELECT id FROM challenge_participants
      WHERE student_id = auth.uid() AND status = 'active'
    )
    AND (
      (activity_type = 'workout' AND points = 10)
      OR (activity_type = 'cardio' AND points = 5)
      OR (activity_type = 'water' AND points = 2)
    )
  );

-- Personal pode inserir ajustes manuais (dedução ou adição)
DROP POLICY IF EXISTS "Personal can insert manual adjustments" ON point_logs;
CREATE POLICY "Personal can insert manual adjustments"
  ON point_logs FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'personal')
    AND activity_type IN ('manual_deduction', 'manual_addition')
    AND description IS NOT NULL AND description != ''
  );

-- NINGUÉM pode fazer UPDATE ou DELETE em point_logs (imutabilidade)
-- Não criamos políticas para UPDATE/DELETE = bloqueado por padrão

-- ============================================================================
-- VIEW: challenge_ranking (Ranking em tempo real)
-- ============================================================================
DROP VIEW IF EXISTS challenge_ranking;
CREATE VIEW challenge_ranking AS
SELECT
  cp.id AS participant_id,
  cp.student_id,
  p.full_name,
  cp.challenge_id,
  cp.status,
  cp.finished_at,
  COALESCE(SUM(pl.points), 0) AS total_points,
  ROW_NUMBER() OVER (ORDER BY COALESCE(SUM(pl.points), 0) DESC) AS rank_position
FROM challenge_participants cp
JOIN profiles p ON p.id = cp.student_id
LEFT JOIN point_logs pl ON pl.participant_id = cp.id
WHERE cp.challenge_id = (SELECT id FROM challenges WHERE is_active = TRUE LIMIT 1)
GROUP BY cp.id, cp.student_id, p.full_name, cp.challenge_id, cp.status, cp.finished_at
ORDER BY total_points DESC;

-- RLS na view: herda das tabelas base, mas garantimos acesso
ALTER VIEW challenge_ranking SET (security_invoker = TRUE);

-- ============================================================================
-- FUNÇÕES RPC (Server-side functions)
-- ============================================================================

-- 1. register_activity(activity_type) -> Registra atividade da aluna
-- O frontend envia APENAS o tipo; o banco define os pontos e valida tudo
DROP FUNCTION IF EXISTS register_activity(activity_type);
CREATE FUNCTION register_activity(p_activity_type activity_type)
RETURNS TABLE (
  success BOOLEAN,
  points INTEGER,
  message TEXT,
  new_total_points INTEGER
) AS $$
DECLARE
  v_participant_id UUID;
  v_points INTEGER;
  v_description TEXT;
  v_new_total INTEGER;
BEGIN
  -- Buscar participação ativa do usuário logado
  SELECT cp.id INTO v_participant_id
  FROM challenge_participants cp
  JOIN challenges c ON c.id = cp.challenge_id
  WHERE cp.student_id = auth.uid()
    AND c.is_active = TRUE
    AND cp.status = 'active'
  LIMIT 1;

  IF v_participant_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 0, 'Desafio não encontrado ou já finalizado', 0;
    RETURN;
  END IF;

  -- Definir pontos e descrição baseados no tipo
  CASE p_activity_type
    WHEN 'workout' THEN
      v_points := 10;
      v_description := 'Treino realizado';
    WHEN 'cardio' THEN
      v_points := 5;
      v_description := 'Cardio realizado';
    WHEN 'water' THEN
      v_points := 2;
      v_description := 'Meta de água batida';
    ELSE
      RETURN QUERY SELECT FALSE, 0, 'Tipo de atividade inválido', 0;
      RETURN;
  END CASE;

  -- Inserir log
  INSERT INTO point_logs (participant_id, activity_type, points, description, created_by)
  VALUES (v_participant_id, p_activity_type, v_points, v_description, auth.uid());

  -- Calcular novo total
  SELECT COALESCE(SUM(points), 0) INTO v_new_total
  FROM point_logs
  WHERE participant_id = v_participant_id;

  RETURN QUERY SELECT TRUE, v_points, 'Você ganhou ' || v_points || ' pontos', v_new_total;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. finish_challenge() -> Finaliza o desafio da aluna
DROP FUNCTION IF EXISTS finish_challenge();
CREATE FUNCTION finish_challenge()
RETURNS TABLE (
  success BOOLEAN,
  message TEXT
) AS $$
DECLARE
  v_participant_id UUID;
BEGIN
  SELECT cp.id INTO v_participant_id
  FROM challenge_participants cp
  JOIN challenges c ON c.id = cp.challenge_id
  WHERE cp.student_id = auth.uid()
    AND c.is_active = TRUE
    AND cp.status = 'active'
  LIMIT 1;

  IF v_participant_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Desafio não encontrado ou já finalizado';
    RETURN;
  END IF;

  UPDATE challenge_participants
  SET status = 'finished', finished_at = NOW()
  WHERE id = v_participant_id;

  RETURN QUERY SELECT TRUE, 'Desafio finalizado com sucesso';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. personal_adjust_points(p_participant_id, p_points, p_reason, p_type)
-- Personal ajusta pontos (positivo ou negativo) com justificativa
DROP FUNCTION IF EXISTS personal_adjust_points(UUID, INTEGER, TEXT, TEXT);
CREATE FUNCTION personal_adjust_points(
  p_participant_id UUID,
  p_points INTEGER,
  p_reason TEXT,
  p_type TEXT -- 'manual_addition' ou 'manual_deduction'
)
RETURNS TABLE (
  success BOOLEAN,
  message TEXT,
  new_total_points INTEGER
) AS $$
DECLARE
  v_new_total INTEGER;
  v_valid_type BOOLEAN;
BEGIN
  -- Verificar se é personal
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'personal') THEN
    RETURN QUERY SELECT FALSE, 'Acesso negado: apenas personal', 0;
    RETURN;
  END IF;

  -- Validar tipo
  v_valid_type := p_type IN ('manual_addition', 'manual_deduction');
  IF NOT v_valid_type THEN
    RETURN QUERY SELECT FALSE, 'Tipo de ajuste inválido', 0;
    RETURN;
  END IF;

  -- Validar pontos não zero
  IF p_points = 0 THEN
    RETURN QUERY SELECT FALSE, 'Valor de pontos deve ser diferente de zero', 0;
    RETURN;
  END IF;

  -- Validar razão
  IF p_reason IS NULL OR p_reason = '' THEN
    RETURN QUERY SELECT FALSE, 'Justificativa é obrigatória', 0;
    RETURN;
  END IF;

  -- Verificar se participante existe e está no desafio ativo
  IF NOT EXISTS (
    SELECT 1 FROM challenge_participants cp
    JOIN challenges c ON c.id = cp.challenge_id
    WHERE cp.id = p_participant_id AND c.is_active = TRUE
  ) THEN
    RETURN QUERY SELECT FALSE, 'Participante não encontrado', 0;
    RETURN;
  END IF;

  -- Inserir ajuste
  INSERT INTO point_logs (participant_id, activity_type, points, description, created_by)
  VALUES (p_participant_id, p_type::activity_type, p_points, p_reason, auth.uid());

  -- Calcular novo total
  SELECT COALESCE(SUM(points), 0) INTO v_new_total
  FROM point_logs
  WHERE participant_id = p_participant_id;

  RETURN QUERY SELECT TRUE, 'Pontos ajustados com sucesso', v_new_total;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. get_student_dashboard() -> Retorna dados completos do painel da aluna
DROP FUNCTION IF EXISTS get_student_dashboard();
CREATE FUNCTION get_student_dashboard()
RETURNS TABLE (
  participant_id UUID,
  full_name TEXT,
  status TEXT,
  finished_at TIMESTAMPTZ,
  total_points INTEGER,
  rank_position INTEGER,
  activities JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cp.id,
    p.full_name,
    cp.status,
    cp.finished_at,
    COALESCE(SUM(pl.points), 0) AS total_points,
    ROW_NUMBER() OVER (ORDER BY COALESCE(SUM(pl.points), 0) DESC) AS rank_position,
    COALESCE(
      JSONB_AGG(
        JSONB_BUILD_OBJECT(
          'id', pl.id,
          'activity_type', pl.activity_type,
          'points', pl.points,
          'description', pl.description,
          'created_at', pl.created_at
        )
        ORDER BY pl.created_at DESC
      ) FILTER (WHERE pl.id IS NOT NULL),
      '[]'::jsonb
    ) AS activities
  FROM challenge_participants cp
  JOIN profiles p ON p.id = cp.student_id
  JOIN challenges c ON c.id = cp.challenge_id
  LEFT JOIN point_logs pl ON pl.participant_id = cp.id
  WHERE cp.student_id = auth.uid()
    AND c.is_active = TRUE
  GROUP BY cp.id, p.full_name, cp.status, cp.finished_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. get_personal_dashboard() -> Retorna todas as alunas para o painel do personal
DROP FUNCTION IF EXISTS get_personal_dashboard();
CREATE FUNCTION get_personal_dashboard()
RETURNS TABLE (
  participant_id UUID,
  student_id UUID,
  full_name TEXT,
  status TEXT,
  finished_at TIMESTAMPTZ,
  total_points INTEGER,
  rank_position INTEGER
) AS $$
BEGIN
  -- Verificar se é personal
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'personal') THEN
    RETURN QUERY SELECT * FROM challenge_ranking WHERE FALSE;
    RETURN;
  END IF;

  RETURN QUERY SELECT * FROM challenge_ranking;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. get_final_scores() -> Retorna tabela final (nome + pontuação) ordenada
DROP FUNCTION IF EXISTS get_final_scores();
CREATE FUNCTION get_final_scores()
RETURNS TABLE (
  full_name TEXT,
  total_points INTEGER
) AS $$
BEGIN
  -- Verificar se é personal
  IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'personal') THEN
    RETURN QUERY SELECT * FROM (VALUES ('', 0)) AS t(full_name, total_points) WHERE FALSE;
    RETURN;
  END IF;

  -- Verificar se todas finalizaram
  IF EXISTS (
    SELECT 1 FROM challenge_participants cp
    JOIN challenges c ON c.id = cp.challenge_id
    WHERE c.is_active = TRUE AND cp.status = 'active'
  ) THEN
    RETURN QUERY SELECT * FROM (VALUES ('', 0)) AS t(full_name, total_points) WHERE FALSE;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT p.full_name, COALESCE(SUM(pl.points), 0) AS total_points
  FROM challenge_participants cp
  JOIN profiles p ON p.id = cp.student_id
  JOIN challenges c ON c.id = cp.challenge_id
  LEFT JOIN point_logs pl ON pl.participant_id = cp.id
  WHERE c.is_active = TRUE
  GROUP BY p.full_name
  ORDER BY total_points DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGER: Cria perfil automaticamente no signup
-- ============================================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
CREATE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Desabilitar RLS temporariamente para esta função (bypass para trigger)
  -- SECURITY DEFINER + row_security = off permite inserir independentemente de policies
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')::TEXT
  );
  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- Se já existe perfil (ex: trigger disparou 2x), ignora
    RETURN NEW;
  WHEN others THEN
    -- Log do erro mas não falha o signup
    RAISE NOTICE 'Erro ao criar perfil: %', SQLERRM;
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Policy de INSERT corrigida: permite quando auth.uid() IS NULL (trigger/system) OU quando é o próprio usuário
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() IS NULL OR auth.uid() = id);

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;