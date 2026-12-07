-- ================================================
-- ESTARDIX — Supabase SQL Migrations (idempotente)
-- Ejecuta este archivo en el SQL Editor de Supabase
-- ================================================

-- 1. Tabla de perfiles (extiende auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabla de tareas
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  deadline TIMESTAMPTZ,
  category TEXT,
  max_score NUMERIC,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Archivos de tareas
CREATE TABLE IF NOT EXISTS task_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'image', 'link')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Entregas
CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'graded', 'late')),
  score NUMERIC,
  feedback TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  graded_at TIMESTAMPTZ,
  UNIQUE(task_id, student_id)
);

-- 5. Archivos de entregas
CREATE TABLE IF NOT EXISTS submission_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'image')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Recursos
CREATE TABLE IF NOT EXISTS resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('pdf', 'image', 'link')),
  url TEXT NOT NULL,
  file_name TEXT,
  created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Auto-crear perfil al registrarse
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'student'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 8. Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;

-- Limpiar políticas existentes antes de recrear
DROP POLICY IF EXISTS "profiles_select" ON profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "tasks_select" ON tasks;
DROP POLICY IF EXISTS "tasks_insert_teacher" ON tasks;
DROP POLICY IF EXISTS "tasks_update_teacher" ON tasks;
DROP POLICY IF EXISTS "tasks_delete_teacher" ON tasks;
DROP POLICY IF EXISTS "task_files_select" ON task_files;
DROP POLICY IF EXISTS "task_files_insert" ON task_files;
DROP POLICY IF EXISTS "submissions_select" ON submissions;
DROP POLICY IF EXISTS "submissions_insert_student" ON submissions;
DROP POLICY IF EXISTS "submissions_update_teacher" ON submissions;
DROP POLICY IF EXISTS "submission_files_select" ON submission_files;
DROP POLICY IF EXISTS "submission_files_insert" ON submission_files;
DROP POLICY IF EXISTS "resources_select" ON resources;
DROP POLICY IF EXISTS "resources_insert" ON resources;
DROP POLICY IF EXISTS "resources_update_teacher" ON resources;
DROP POLICY IF EXISTS "resources_delete_teacher" ON resources;
DROP POLICY IF EXISTS "storage_insert_submissions" ON storage.objects;
DROP POLICY IF EXISTS "storage_select_submissions" ON storage.objects;
DROP POLICY IF EXISTS "storage_insert_resources" ON storage.objects;
DROP POLICY IF EXISTS "storage_select_resources" ON storage.objects;

-- Profiles
CREATE POLICY "profiles_select" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Tasks
CREATE POLICY "tasks_select" ON tasks FOR SELECT TO authenticated USING (true);
CREATE POLICY "tasks_insert_teacher" ON tasks FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);
CREATE POLICY "tasks_update_teacher" ON tasks FOR UPDATE TO authenticated
  USING (auth.uid() = created_by);
CREATE POLICY "tasks_delete_teacher" ON tasks FOR DELETE TO authenticated
  USING (auth.uid() = created_by);

-- Task files
CREATE POLICY "task_files_select" ON task_files FOR SELECT TO authenticated USING (true);
CREATE POLICY "task_files_insert" ON task_files FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM tasks WHERE tasks.id = task_id AND tasks.created_by = auth.uid()));

-- Submissions
CREATE POLICY "submissions_select" ON submissions FOR SELECT TO authenticated
  USING (
    auth.uid() = student_id
    OR EXISTS (SELECT 1 FROM tasks WHERE tasks.id = task_id AND tasks.created_by = auth.uid())
  );
CREATE POLICY "submissions_insert_student" ON submissions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = student_id);
CREATE POLICY "submissions_update_teacher" ON submissions FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM tasks WHERE tasks.id = task_id AND tasks.created_by = auth.uid()));

-- Submission files
CREATE POLICY "submission_files_select" ON submission_files FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM submissions WHERE submissions.id = submission_id
    AND (
      submissions.student_id = auth.uid()
      OR EXISTS (SELECT 1 FROM tasks WHERE tasks.id = submissions.task_id AND tasks.created_by = auth.uid())
    )
  ));
CREATE POLICY "submission_files_insert" ON submission_files FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM submissions WHERE submissions.id = submission_id AND submissions.student_id = auth.uid()
  ));

-- Resources
CREATE POLICY "resources_select" ON resources FOR SELECT TO authenticated USING (true);
CREATE POLICY "resources_insert" ON resources FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);
CREATE POLICY "resources_update_teacher" ON resources FOR UPDATE TO authenticated
  USING (auth.uid() = created_by);
CREATE POLICY "resources_delete_teacher" ON resources FOR DELETE TO authenticated
  USING (auth.uid() = created_by);

-- 9. Storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('submissions', 'submissions', true) ON CONFLICT DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('resources', 'resources', true) ON CONFLICT DO NOTHING;

-- Storage policies
CREATE POLICY "storage_insert_submissions" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'submissions');

CREATE POLICY "storage_select_submissions" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'submissions');

CREATE POLICY "storage_insert_resources" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'resources');

CREATE POLICY "storage_select_resources" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'resources');

-- 10. Índices
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_submissions_task_id ON submissions(task_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student_id ON submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_resources_created_by ON resources(created_by);
CREATE INDEX IF NOT EXISTS idx_resources_category ON resources(category);

-- ================================================
-- 11. Columnas adicionales para perfil completo
-- Ejecutar una vez — es idempotente (IF NOT EXISTS)
-- ================================================

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS apellido_paterno TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS apellido_materno TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS ci TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS fecha_nacimiento DATE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS genero TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS telefono TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_contacto TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS especialidad TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS institucion TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS carrera TEXT;

-- Bucket para avatares
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS "storage_insert_avatars" ON storage.objects;
DROP POLICY IF EXISTS "storage_select_avatars" ON storage.objects;

CREATE POLICY "storage_insert_avatars" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "storage_select_avatars" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'avatars');

-- ================================================
-- 12. Habilitar "video" como resource_type (Videos de Estadística)
-- Cambia el CHECK constraint para permitir 'video',
-- permite url NULL (estado "pendiente de subida"),
-- y crea el bucket de videos si no existe.
-- Idempotente — se puede ejecutar varias veces.
-- ================================================

-- Eliminar el CHECK antiguo para reemplazarlo por uno que incluya 'video'
ALTER TABLE resources DROP CONSTRAINT IF EXISTS resources_resource_type_check;
ALTER TABLE resources ADD CONSTRAINT resources_resource_type_check
  CHECK (resource_type IN ('pdf', 'image', 'link', 'video'));

-- Permitir url sin valor (recurso en espera del video subido)
ALTER TABLE resources ALTER COLUMN url DROP NOT NULL;

-- Bucket para videos
INSERT INTO storage.buckets (id, name, public) VALUES ('resource-videos', 'resource-videos', true) ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS "storage_insert_resource_videos" ON storage.objects;
DROP POLICY IF EXISTS "storage_select_resource_videos" ON storage.objects;

CREATE POLICY "storage_insert_resource_videos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'resource-videos');

CREATE POLICY "storage_select_resource_videos" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'resource-videos');

