import React, { useState } from 'react';
import { UserPlus, Shield } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { UserRole } from '../../types';

const SettingsUsersPage: React.FC = () => {
  const { internalUsers, addInternalUser, updateInternalUserRole, toggleInternalUserActive } =
    useAppData();
  const toast = useToast();

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [departamento, setDepartamento] = useState('Atracción de Talento');
  const [rol, setRol] = useState<UserRole>('reclutador');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !correo.trim()) return;
    addInternalUser({
      nombre: nombre.trim(),
      correo: correo.trim(),
      departamento,
      rol,
      activo: true,
    });
    setNombre('');
    setCorreo('');
    toast.success('Usuario interno agregado', `Se asignó el rol ${rol}.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Ajustes, Roles y Usuarios</h1>
        <p className="text-sm text-slate-500">
          Administra permisos RBAC del equipo interno de reclutamiento y administración.
        </p>
      </div>

      <form onSubmit={handleAdd} className="card-nexa grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="text"
          required
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Nombre completo *"
          className="input-field"
        />
        <input
          type="email"
          required
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          placeholder="Correo corporativo *"
          className="input-field"
        />
        <input
          type="text"
          value={departamento}
          onChange={(e) => setDepartamento(e.target.value)}
          placeholder="Departamento"
          className="input-field"
        />
        <select
          value={rol}
          onChange={(e) => setRol(e.target.value as UserRole)}
          className="input-field"
        >
          <option value="reclutador">Reclutador</option>
          <option value="admin">Administrador</option>
        </select>

        <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
          <button type="submit" className="btn-primary">
            <UserPlus className="h-4 w-4" /> Agregar Usuario Interno
          </button>
        </div>
      </form>

      <div className="card-nexa overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-indigo-100 bg-nexa-soft text-xs uppercase text-nexa-deep">
            <tr>
              <th className="px-4 py-3 font-bold">Usuario</th>
              <th className="px-4 py-3 font-bold">Departamento</th>
              <th className="px-4 py-3 font-bold">Rol RBAC</th>
              <th className="px-4 py-3 text-right font-bold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {internalUsers.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-bold text-nexa-slate">{u.nombre}</p>
                  <p className="text-xs text-slate-500">{u.correo}</p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">{u.departamento}</td>
                <td className="px-4 py-3">
                  <div className="inline-flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-nexa-primary" />
                    <select
                      value={u.rol}
                      onChange={(e) => {
                        updateInternalUserRole(u.id, e.target.value as UserRole);
                        toast.info('Rol actualizado', `${u.nombre} ahora es ${e.target.value}.`);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold capitalize"
                    >
                      <option value="admin">admin</option>
                      <option value="reclutador">reclutador</option>
                      <option value="candidato">candidato</option>
                    </select>
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      toggleInternalUserActive(u.id);
                      toast.info('Estado actualizado', u.nombre);
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      u.activo
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {u.activo ? 'Activo' : 'Suspendido'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SettingsUsersPage;
