import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { updateProfile, uploadAvatar } from "@/lib/profile";
import type { Profile, UserRole } from "@/lib/types";
import { Camera, CheckCircle2, Save, User } from "lucide-react";
import { toast } from "sonner";

const REQUIRED_FIELDS_STUDENT = [
  "full_name",
  "apellido_paterno",
  "ci",
  "fecha_nacimiento",
  "genero",
  "institucion",
  "carrera",
  "telefono",
] as const;

const REQUIRED_FIELDS_TEACHER = [
  "full_name",
  "apellido_paterno",
  "ci",
  "fecha_nacimiento",
  "genero",
  "especialidad",
  "telefono",
] as const;

function calcPercent(profile: Profile | null): number {
  if (!profile) return 0;
  const fields =
    profile.role === "teacher" ? REQUIRED_FIELDS_TEACHER : REQUIRED_FIELDS_STUDENT;
  const filled = fields.filter((f) => {
    const v = profile[f as keyof Profile];
    return v !== null && v !== undefined && String(v).trim() !== "";
  }).length;
  return Math.round((filled / fields.length) * 100);
}

function ProgressRing({ percent }: { percent: number }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const offset = c - (percent / 100) * c;
  return (
    <svg width="100" height="100" viewBox="0 0 100 100" className="shrink-0">
      <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="6"
        className="text-stroke" />
      <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth="6"
        strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
        className="text-[#4e85bf] transition-all duration-700"
        transform="rotate(-90 50 50)" />
      <text x="50" y="50" textAnchor="middle" dominantBaseline="central"
        className="fill-text-primary text-sm font-semibold font-body">
        {percent}%
      </text>
    </svg>
  );
}

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <label className="block text-xs text-muted uppercase tracking-wider mb-1">
      {label}
      {required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
  );
}

function TextInput({
  label,
  value,
  onChange,
  required,
  placeholder,
  type = "text",
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  placeholder?: string;
  type?: string;
  maxLength?: number;
}) {
  return (
    <div>
      <FieldLabel label={label} required={required} />
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60"
      />
    </div>
  );
}

export default function ProfilePage() {
  const { profile, token, refreshProfile } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    apellido_paterno: "",
    apellido_materno: "",
    no_apellido_paterno: false,
    no_apellido_materno: false,
    ci: "",
    fecha_nacimiento: "",
    genero: "",
    telefono: "",
    email_contacto: "",
    especialidad: "",
    institucion: "",
    carrera: "",
  });

  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        apellido_paterno: profile.apellido_paterno ?? "",
        apellido_materno: profile.apellido_materno ?? "",
        no_apellido_paterno: !profile.apellido_paterno,
        no_apellido_materno: !profile.apellido_materno,
        ci: profile.ci ?? "",
        fecha_nacimiento: profile.fecha_nacimiento ?? "",
        genero: profile.genero ?? "",
        telefono: profile.telefono ?? "",
        email_contacto: profile.email_contacto ?? "",
        especialidad: profile.especialidad ?? "",
        institucion: profile.institucion ?? "",
        carrera: profile.carrera ?? "",
      });
    }
  }, [profile]);

  const set = useCallback(
    (key: string, val: string | boolean) => {
      setForm((f) => ({ ...f, [key]: val }));
      setDirty(true);
    },
    [],
  );

  const profilePercent = useMemo(() => {
    const merged: Profile = {
      ...(profile as Profile),
      full_name: form.full_name,
      apellido_paterno: form.no_apellido_paterno ? null : form.apellido_paterno,
      apellido_materno: form.no_apellido_materno ? null : form.apellido_materno,
      ci: form.ci,
      fecha_nacimiento: form.fecha_nacimiento || null,
      genero: form.genero,
      telefono: form.telefono,
      email_contacto: form.email_contacto,
      especialidad: form.especialidad,
      institucion: form.institucion,
      carrera: form.carrera,
    };
    return calcPercent(merged);
  }, [form, profile]);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("La imagen no puede superar 5 MB");
      return;
    }
    setUploadingAvatar(true);
    try {
      await uploadAvatar(token, file);
      await refreshProfile();
      toast.success("Foto de perfil actualizada");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al subir imagen";
      console.error("[avatar upload]", err);
      toast.error(msg);
    }
    setUploadingAvatar(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleSave() {
    if (!profile) return;
    if (!form.full_name.trim()) {
      toast.error("El nombre es obligatorio");
      return;
    }
    if (form.ci && !/^\d+$/.test(form.ci)) {
      toast.error("El carnet/C.I. solo debe contener dígitos");
      return;
    }
    if (form.fecha_nacimiento && new Date(form.fecha_nacimiento) > new Date()) {
      toast.error("La fecha de nacimiento no puede ser futura");
      return;
    }
    setSaving(true);
    try {
      await updateProfile(token, {
        id: profile.id,
        full_name: form.full_name.trim(),
        apellido_paterno: form.no_apellido_paterno ? null : form.apellido_paterno.trim() || null,
        apellido_materno: form.no_apellido_materno ? null : form.apellido_materno.trim() || null,
        ci: form.ci.trim() || null,
        fecha_nacimiento: form.fecha_nacimiento || null,
        genero: form.genero || null,
        telefono: form.telefono.trim() || null,
        email_contacto: form.email_contacto.trim() || null,
        especialidad: form.especialidad.trim() || null,
        institucion: form.institucion.trim() || null,
        carrera: form.carrera.trim() || null,
      });
      await refreshProfile();
      setDirty(false);
      toast.success("Perfil guardado correctamente");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al guardar";
      console.error("[profile save]", err);
      toast.error(msg);
    }
    setSaving(false);
  }

  if (!profile) {
    return (
      <div className="p-8 text-muted text-sm">Cargando perfil...</div>
    );
  }

  const isTeacher = profile.role === "teacher";

  return (
    <div className="p-6 md:p-8 max-w-3xl pb-24">
      {/* Header */}
      <div className="flex items-start gap-6 mb-8">
        <div className="relative shrink-0">
          <div className="h-24 w-24 rounded-full bg-surface border-2 border-stroke overflow-hidden flex items-center justify-center">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="Avatar" className="h-full w-full object-cover" />
            ) : (
              <User className="h-10 w-10 text-muted" />
            )}
          </div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploadingAvatar}
            className="absolute -bottom-1 -right-1 z-10 h-8 w-8 rounded-full bg-text-primary text-bg flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-50"
            title="Cambiar foto"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleAvatarChange}
            className="hidden"
          />
        </div>
        <div className="flex-1 min-w-0 pt-1">
          <h1 className="text-2xl font-display italic text-text-primary truncate">
            {profile.full_name || "Sin nombre"}
          </h1>
          <p className="text-sm text-muted capitalize mt-0.5">{profile.role}</p>
        </div>
        <div className="shrink-0 pt-1">
          <ProgressRing percent={profilePercent} />
        </div>
      </div>

      {/* Banner */}
      {profilePercent === 100 && (
        <div className="mb-6 flex items-center gap-3 px-5 py-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          Tu perfil está completo
        </div>
      )}

      {/* Identidad */}
      <div className="bg-surface/30 border border-stroke rounded-2xl p-6 mb-5">
        <h2 className="text-lg font-display italic text-text-primary mb-5">Identidad</h2>
        <div className="space-y-4">
          <TextInput
            label="Nombre"
            value={form.full_name}
            onChange={(v) => set("full_name", v)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Apellido paterno" required />
              <input
                value={form.apellido_paterno}
                onChange={(e) => set("apellido_paterno", e.target.value)}
                disabled={form.no_apellido_paterno}
                placeholder={form.no_apellido_paterno ? "No aplica" : ""}
                className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60 disabled:opacity-40"
              />
              <label className="flex items-center gap-2 mt-2 text-xs text-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.no_apellido_paterno}
                  onChange={(e) => {
                    set("no_apellido_paterno", e.target.checked);
                    if (e.target.checked) set("apellido_paterno", "");
                  }}
                  className="rounded border-stroke"
                />
                No tengo apellido paterno
              </label>
            </div>
            <div>
              <FieldLabel label="Apellido materno" />
              <input
                value={form.apellido_materno}
                onChange={(e) => set("apellido_materno", e.target.value)}
                disabled={form.no_apellido_materno}
                placeholder={form.no_apellido_materno ? "No aplica" : ""}
                className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60 disabled:opacity-40"
              />
              <label className="flex items-center gap-2 mt-2 text-xs text-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.no_apellido_materno}
                  onChange={(e) => {
                    set("no_apellido_materno", e.target.checked);
                    if (e.target.checked) set("apellido_materno", "");
                  }}
                  className="rounded border-stroke"
                />
                No tengo apellido materno
              </label>
            </div>
          </div>
          <TextInput
            label="Carnet / C.I."
            value={form.ci}
            onChange={(v) => set("ci", v)}
            required
            placeholder="Solo dígitos"
            maxLength={20}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel label="Fecha de nacimiento" required />
              <input
                type="date"
                value={form.fecha_nacimiento}
                onChange={(e) => set("fecha_nacimiento", e.target.value)}
                max={new Date().toISOString().split("T")[0]}
                className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60"
              />
            </div>
            <div>
              <FieldLabel label="Género" required />
              <select
                value={form.genero}
                onChange={(e) => set("genero", e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60"
              >
                <option value="">Seleccionar...</option>
                <option value="masculino">Masculino</option>
                <option value="femenino">Femenino</option>
                <option value="otro">Otro</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Contacto */}
      <div className="bg-surface/30 border border-stroke rounded-2xl p-6 mb-5">
        <h2 className="text-lg font-display italic text-text-primary mb-5">Contacto</h2>
        <div className="space-y-4">
          <TextInput
            label="Teléfono"
            value={form.telefono}
            onChange={(v) => set("telefono", v)}
            required
            placeholder="Ej: 70123456"
          />
          <TextInput
            label="Email de contacto"
            value={form.email_contacto}
            onChange={(v) => set("email_contacto", v)}
            type="email"
            placeholder="email@ejemplo.com"
          />
        </div>
      </div>

      {/* Rol específico */}
      <div className="bg-surface/30 border border-stroke rounded-2xl p-6 mb-5">
        <h2 className="text-lg font-display italic text-text-primary mb-5">
          {isTeacher ? "Información Académica" : "Información Estudiantil"}
        </h2>
        {isTeacher ? (
          <TextInput
            label="Especialidad / Materia"
            value={form.especialidad}
            onChange={(v) => set("especialidad", v)}
            required
            placeholder="Ej: Estadística Descriptiva"
          />
        ) : (
          <div className="space-y-4">
            <TextInput
              label="Institución"
              value={form.institucion}
              onChange={(v) => set("institucion", v)}
              required
              placeholder="Nombre de tu institución"
            />
            <TextInput
              label="Carrera"
              value={form.carrera}
              onChange={(v) => set("carrera", v)}
              required
              placeholder="Ej: Ingeniería de Sistemas"
            />
          </div>
        )}
      </div>

      {/* Save button */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-stroke bg-bg/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-6 md:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ProgressRing percent={profilePercent} />
            <div>
              <p className="text-xs text-muted">Perfil completo</p>
              <p className="text-sm font-medium text-text-primary">{profilePercent}%</p>
            </div>
          </div>
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-text-primary text-bg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Guardando..." : "Guardar perfil"}
          </button>
        </div>
      </div>
    </div>
  );
}
