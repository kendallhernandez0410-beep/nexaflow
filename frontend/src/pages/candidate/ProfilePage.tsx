import React, { useState } from 'react';
import { Save, Plus, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ProfilePage: React.FC = () => {
  const { user, updateUserProfile } = useAuth();
  const toast = useToast();

  const [nombre, setNombre] = useState(user?.nombre_completo || '');
  const [titular, setTitular] = useState(user?.titular || '');
  const [telefono, setTelefono] = useState(user?.telefono || '');
  const [ubicacion, setUbicacion] = useState(user?.ubicacion || 'San José, Costa Rica');
  const [cvTexto, setCvTexto] = useState(user?.cv_texto || '');
  const [habilidades, setHabilidades] = useState<string[]>(user?.habilidades || []);
  const [newSkill, setNewSkill] = useState('');

  const addSkill = () => {
    const clean = newSkill.trim();
    if (!clean || habilidades.includes(clean)) return;
    setHabilidades((prev) => [...prev, clean]);
    setNewSkill('');
  };

  const removeSkill = (skill: string) => {
    setHabilidades((prev) => prev.filter((s) => s !== skill));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      nombre_completo: nombre,
      titular,
      telefono,
      ubicacion,
      cv_texto: cvTexto,
      habilidades,
    });
    toast.success('Perfil actualizado', 'Tus cambios se guardaron correctamente.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Mi Perfil Profesional</h1>
        <p className="text-sm text-slate-500">
          Mantén tu titular, resumen profesional y habilidades al día para mejorar tu ajuste IA.
        </p>
      </div>

      <form onSubmit={handleSave} className="card-nexa space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-nexa-slate">
              Nombre completo
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-nexa-slate">
              Titular profesional
            </label>
            <input
              type="text"
              value={titular}
              onChange={(e) => setTitular(e.target.value)}
              placeholder="Ej. Desarrolladora Full Stack React / Node.js"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-nexa-slate">Teléfono</label>
            <input
              type="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-nexa-slate">Ubicación</label>
            <input
              type="text"
              value={ubicacion}
              onChange={(e) => setUbicacion(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-nexa-slate">
            Resumen profesional / Texto de CV (usado por Coach IA)
          </label>
          <textarea
            rows={4}
            value={cvTexto}
            onChange={(e) => setCvTexto(e.target.value)}
            placeholder="Describe tu experiencia, logros cuantificables y proyectos clave..."
            className="input-field"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-nexa-slate">Habilidades</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
              placeholder="Agregar habilidad (ej. PostgreSQL)"
              className="input-field"
            />
            <button type="button" onClick={addSkill} className="btn-secondary shrink-0">
              <Plus className="h-4 w-4" /> Agregar
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {habilidades.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 rounded-full bg-nexa-soft px-3 py-1 text-xs font-semibold text-nexa-primary"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => removeSkill(skill)}
                  className="rounded-full hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button type="submit" className="btn-primary">
            <Save className="h-4 w-4" /> Guardar cambios
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfilePage;
