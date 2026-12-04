import React, { useState } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';

const MessagesPage: React.FC = () => {
  const { user } = useAuth();
  const { messages, sendMessage } = useAppData();
  const [text, setText] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    sendMessage('candidato', user?.nombre_completo || 'Candidato', trimmed);
    setText('');
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-nexa-slate">Mensajes con Reclutadores</h1>
        <p className="text-sm text-slate-500">
          Chat bidireccional directo sobre tus postulaciones y entrevistas.
        </p>
      </div>

      <div className="card-nexa flex h-[68vh] flex-col p-0 overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-indigo-100 bg-nexa-soft px-5 py-3.5">
          <MessageSquare className="h-5 w-5 text-nexa-primary" />
          <div>
            <p className="text-sm font-bold text-nexa-deep">Kendall Hernández · NexaFlow CR</p>
            <p className="text-[11px] text-slate-500">Vacante: Desarrollador Full Stack Senior</p>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {messages.map((msg) => {
            const isMine = msg.remitente === 'candidato';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <span className="mb-1 text-[11px] font-semibold text-slate-400">
                  {msg.nombreRemitente} · {msg.hora}
                </span>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-xs sm:max-w-lg ${
                    isMine
                      ? 'rounded-br-sm bg-nexa-primary text-white'
                      : 'rounded-bl-sm bg-nexa-soft text-nexa-slate'
                  }`}
                >
                  {msg.contenido}
                </div>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-indigo-100 bg-white p-3.5"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escribe un mensaje al reclutador..."
            className="input-field"
          />
          <button type="submit" className="btn-primary shrink-0 px-4">
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default MessagesPage;
