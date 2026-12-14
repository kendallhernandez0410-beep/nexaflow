import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Download, Sparkles, CheckCircle2, Save } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';

export interface GeneratedBannerData {
  titulo: string;
  copy: {
    headline: string;
    bullets: string[];
    callToAction: string;
  };
  svgMarkup: string;
}

interface BannerPreviewModalProps {
  banner: GeneratedBannerData | null;
  onClose: () => void;
}

const BannerPreviewModal: React.FC<BannerPreviewModalProps> = ({ banner, onClose }) => {
  const toast = useToast();
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!banner) return;
    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById('root');
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    const prevRoot = root ? root.style.overflow : '';

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    if (root) root.style.overflow = 'hidden';

    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      if (root) root.style.overflow = prevRoot;
    };
  }, [banner]);

  if (!banner) return null;

  const buildSafeSlug = () =>
    banner.titulo
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .slice(0, 40);

  const renderSvgToPngBase64 = (): Promise<string> =>
    new Promise((resolve, reject) => {
      const svgBlob = new Blob([banner.svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 628;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(svgUrl);
          reject(new Error('No se pudo inicializar el lienzo PNG.'));
          return;
        }
        ctx.drawImage(img, 0, 0, 1200, 628);
        const dataUrl = canvas.toDataURL('image/png', 1.0);
        URL.revokeObjectURL(svgUrl);
        resolve(dataUrl);
      };
      img.onerror = () => {
        URL.revokeObjectURL(svgUrl);
        reject(new Error('Error al renderizar la imagen PNG.'));
      };
      img.src = svgUrl;
    });

  const handleSaveToDrive = async () => {
    setSaving(true);
    try {
      const imagenBase64 = await renderSvgToPngBase64();
      const { data } = await axiosClient.post('/agents/guardar-banner', {
        titulo: banner.titulo,
        nombreArchivo: `NexaFlow_Banner_${buildSafeSlug()}_1200x628`,
        imagenBase64,
        copy: banner.copy,
      });
      const saved = data?.data || {};
      if (saved.guardadoEnDrive) {
        toast.success('Imagen guardada', 'El banner se almacenó correctamente en Google Drive.');
      } else {
        toast.success(
          'Imagen guardada',
          'Banner almacenado en el archivo de NexaFlow. Configura el enlace de Drive para sincronizarlo en tu carpeta.'
        );
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: { message?: string } } } };
      toast.error(
        'No se pudo guardar',
        apiErr?.response?.data?.error?.message || 'Ocurrió un error al guardar la imagen.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPng = () => {
    setExporting(true);
    try {
      const svgBlob = new Blob([banner.svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 628;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 1200, 628);
          canvas.toBlob(
            (pngBlob) => {
              if (pngBlob) {
                const pngUrl = URL.createObjectURL(pngBlob);
                const link = document.createElement('a');
                const safeSlug = banner.titulo
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .replace(/[^a-zA-Z0-9]+/g, '_')
                  .slice(0, 40);
                link.href = pngUrl;
                link.download = `NexaFlow_Banner_${safeSlug}_1200x628.png`;
                link.click();
                URL.revokeObjectURL(pngUrl);
                toast.success('Banner descargado en PNG', 'Resolución 1200×628px lista para LinkedIn.');
              }
              URL.revokeObjectURL(svgUrl);
              setExporting(false);
            },
            'image/png',
            1.0
          );
        } else {
          URL.revokeObjectURL(svgUrl);
          setExporting(false);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(svgUrl);
        setExporting(false);
        toast.error('Error al renderizar PNG', 'Intenta nuevamente.');
      };

      img.src = svgUrl;
    } catch {
      setExporting(false);
      toast.error('No se pudo exportar el PNG');
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] m-0 flex h-dvh w-screen items-center justify-center overflow-hidden bg-nexa-deep p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Vista previa de Banner Social"
    >
      <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-indigo-200/30 bg-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between bg-nexa-deep px-6 py-4 text-white">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-nexa-glow" />
            <div>
              <h2 className="text-base font-extrabold">
                Banner Social Generado — {banner.titulo}
              </h2>
              <p className="text-xs text-indigo-200">
                Formato LinkedIn y Redes Sociales · 1200×628px · Libro de Marca NexaFlow
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-indigo-200 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar vista previa"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="no-scrollbar space-y-4 overflow-y-auto p-6">
          {/* Vista previa SVG responsiva 1200x628 */}
          <div
            className="overflow-hidden rounded-xl border border-indigo-200 shadow-lg [&_svg]:h-auto [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: banner.svgMarkup }}
          />

          {/* Copy generado listo para copiar en LinkedIn */}
          <div className="rounded-xl border border-indigo-100 bg-nexa-soft/60 p-4 text-xs text-nexa-deep">
            <p className="font-extrabold">Copy sugerido para publicación:</p>
            <p className="mt-1 font-semibold">{banner.copy.headline}</p>
            <ul className="mt-2 space-y-1">
              {banner.copy.bullets.map((b) => (
                <li key={b} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-nexa-primary" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <button type="button" onClick={onClose} className="btn-secondary text-xs">
            Cerrar
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveToDrive}
            className="btn-secondary text-xs"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadPng}
            className="btn-primary text-xs"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exportando PNG...' : 'Descargar PNG (1200×628)'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default BannerPreviewModal;
