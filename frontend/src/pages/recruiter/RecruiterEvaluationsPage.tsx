import React, { useState } from 'react';
import { Sparkles, PlusCircle } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { TechQuestion } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';

const RecruiterEvaluationsPage: React.FC = () => {
  const { evaluations, addEvaluation } = useAppData();
  const toast = useToast();

  const [puesto, setPuesto] = useState('Backend Node.js & PostgreSQL');
  const [nivel, setNivel] = useState<'Junior' | 'Mid' | 'Senior'>('Senior');
  const [tecnologias, setTecnologias] = useState('Node.js, Express, PostgreSQL, JWT');
  const [cantidad, setCantidad] = useState(3);
  const [generating, setGenerating] = useState(false);

  const handleGenerateAi = async () => {
    setGenerating(true);
    try {
      const { data } = await axiosClient.post('/agents/tech-test-generator', {
        puesto,
        nivel,
        tecnologias: tecnologias.split(',').map((t) => t.trim()),
        cantidadPreguntas: cantidad,
      });
      const res = data.data?.resultado;
      const preguntas: TechQuestion[] = res?.preguntas || [];
      addEvaluation({
        titulo: `Prueba IA: ${res?.puesto || puesto}`,
        puesto: res?.puesto || puesto,
        nivel,
        tiempoMinutos: res?.tiempoSugeridoMinutos || 15,
        estado: 'Pendiente',
        origen: 'IA',
        preguntas,
      });
      toast.success('Prueba generada con IA', 'Creada con techTestGeneratorAgent y asignada.');
    } catch {
      const fallbackQuestions: TechQuestion[] = [
        {
          id: 1,
          tema: 'Express Middleware',
          enunciado: '¿Cuál es el propósito del cuarto parámetro (err) en un middleware de Express?',
          opciones: {
            A: 'Definir rutas estáticas',
            B: 'Capturar y centralizar errores de la aplicación',
            C: 'Firmar tokens JWT automáticamente',
            D: 'Ejecutar migraciones SQL',
          },
          respuestaCorrecta: 'B',
          explicacion: 'Express reconoce middlewares de 4 parámetros (err, req, res, next) como manejadores de errores.',
        },
        {
          id: 2,
          tema: 'PostgreSQL ACID',
          enunciado: '¿Qué comando revierte todos los cambios en una transacción SQL cuando ocurre un error?',
          opciones: { A: 'COMMIT', B: 'TRUNCATE', C: 'ROLLBACK', D: 'VACUUM' },
          respuestaCorrecta: 'C',
          explicacion: 'ROLLBACK deshace las operaciones pendientes desde BEGIN.',
        },
        {
          id: 3,
          tema: 'Seguridad de Contraseñas',
          enunciado: '¿Por qué se utiliza bcrypt en lugar de SHA-256 simple para contraseñas?',
          opciones: {
            A: 'Porque bcrypt es reversible',
            B: 'Porque incluye salt y factor de costo adaptable contra fuerza bruta',
            C: 'Porque ocupa menos memoria RAM',
            D: 'Porque no requiere dependencias',
          },
          respuestaCorrecta: 'B',
          explicacion: 'bcrypt incorpora salting automático y un factor de trabajo que frena ataques de fuerza bruta.',
        },
      ];

      addEvaluation({
        titulo: `Prueba IA (Respaldo): ${puesto}`,
        puesto,
        nivel,
        tiempoMinutos: 15,
        estado: 'Pendiente',
        origen: 'IA',
        preguntas: fallbackQuestions,
      });
      toast.info(
        'Cuestionario creado en modo respaldo',
        'Configura AI_API_KEY en backend/.env para usar techTestGeneratorAgent en vivo.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateManual = () => {
    addEvaluation({
      titulo: `Evaluación Manual: ${puesto}`,
      puesto,
      nivel,
      tiempoMinutos: 20,
      estado: 'Pendiente',
      origen: 'Manual',
      preguntas: [
        {
          id: 1,
          tema: 'Arquitectura',
          enunciado: '¿Qué ventaja principal aporta una arquitectura por capas en Express?',
          opciones: {
            A: 'Acoplar SQL dentro de las rutas',
            B: 'Separar responsabilidades y facilitar pruebas unitarias',
            C: 'Eliminar el uso de middlewares',
            D: 'Evitar el uso de TypeScript',
          },
          respuestaCorrecta: 'B',
          explicacion: 'La separación en rutas, controladores, servicios y modelos mejora mantenibilidad y testing.',
        },
      ],
    });
    toast.success('Prueba manual creada', `Agregada para ${puesto}.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Gestión de Evaluaciones Técnicas</h1>
        <p className="text-sm text-slate-500">
          Crea cuestionarios manuales o genera pruebas JSON automáticamente con{' '}
          <code>techTestGeneratorAgent</code>.
        </p>
      </div>

      <div className="card-nexa space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={puesto}
            onChange={(e) => setPuesto(e.target.value)}
            placeholder="Puesto a evaluar"
            className="input-field"
          />
          <select
            value={nivel}
            onChange={(e) => setNivel(e.target.value as 'Junior' | 'Mid' | 'Senior')}
            className="input-field"
          >
            <option value="Junior">Junior</option>
            <option value="Mid">Mid</option>
            <option value="Senior">Senior</option>
          </select>
          <input
            type="text"
            value={tecnologias}
            onChange={(e) => setTecnologias(e.target.value)}
            placeholder="Tecnologías (coma)"
            className="input-field"
          />
          <input
            type="number"
            min={3}
            max={15}
            value={cantidad}
            onChange={(e) => setCantidad(Number(e.target.value))}
            className="input-field"
          />
        </div>

        {generating && <LoadingSpinner label="Generando cuestionario técnico en JSON..." />}

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={handleCreateManual} className="btn-secondary">
            <PlusCircle className="h-4 w-4" /> Crear Prueba Manual
          </button>
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateAi}
            className="btn-primary"
          >
            <Sparkles className="h-4 w-4" /> Generar con techTestGeneratorAgent
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {evaluations.map((ev) => (
          <div key={ev.id} className="card-nexa">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-nexa-soft px-2.5 py-0.5 text-[11px] font-bold text-nexa-primary">
                Origen: {ev.origen} · {ev.nivel}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {ev.preguntas.length} preguntas
              </span>
            </div>
            <h2 className="mt-2 text-sm font-bold text-nexa-slate">{ev.titulo}</h2>
            <p className="text-xs text-slate-500">
              Puesto: {ev.puesto} · {ev.tiempoMinutos} min
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecruiterEvaluationsPage;
