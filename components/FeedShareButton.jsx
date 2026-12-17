'use client';
import { useState } from 'react';
import { Layers, Share, Copy, Check } from 'lucide-react';
import { toast } from 'react-toastify';
import { processImageInBrowser, processFramedBlurImageInBrowser, getFeedCarouselLandscapeSize } from '@/utils/processImageInBrowser';
import { convertBlobToJpeg } from '@/utils/convertBlobToJpeg';
import { buildFeedCaption } from '@/utils/feedCaption';

function FeedToggleSwitch({ label, checked, disabled, isDark, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className={`flex items-center justify-between gap-2.5 px-3 py-2 border text-[12px] font-medium transition-colors disabled:opacity-50 ${
        isDark
          ? 'bg-[#1f1f1f] border-[#333] text-zinc-200 hover:border-[#444]'
          : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300'
      }`}
    >
      <span className="truncate">{label}</span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-[var(--color-brand)]' : isDark ? 'bg-[#3a3a3a]' : 'bg-gray-300'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
}

export default function FeedShareButton({ property, variant = 'light', disabled = false }) {
  const [status, setStatus] = useState('idle'); // 'idle', 'preparing', 'ready'
  const [progress, setProgress] = useState(0);
  const [filesToShare, setFilesToShare] = useState([]);
  const [showLogo, setShowLogo] = useState(true);
  const [showDetails, setShowDetails] = useState(true);
  const [fitMode, setFitMode] = useState('cover');
  const [captionCopied, setCaptionCopied] = useState(false);

  const isDark = variant === 'dark';
  const isLandscapeOnly = fitMode === 'landscape';
  const effectiveShowLogo = isLandscapeOnly ? false : showLogo;
  const effectiveShowDetails = isLandscapeOnly ? false : showDetails;

  const maxImages = Math.min(property?.images?.length || 0, 7);
  if (maxImages === 0) return null;

  const resetPreparedState = () => {
    if (status === 'ready') {
      setStatus('idle');
      setFilesToShare([]);
      setProgress(0);
      setCaptionCopied(false);
    }
  };

  const handleToggleOption = (setter) => () => {
    if (disabled) return;
    setter((prev) => !prev);
    resetPreparedState();
  };

  const handleSelectFitMode = (nextFit) => () => {
    if (disabled || nextFit === fitMode) return;
    setFitMode(nextFit);
    resetPreparedState();
  };

  const handlePrepare = async () => {
    if (disabled) return;
    setStatus('preparing');
    setProgress(0);
    setCaptionCopied(false);
    const generatedFiles = [];
    const propertyId = property._id || property.id;

    try {
      const carouselUrls = Array.from({ length: maxImages }, (_, idx) => {
        const entry = property?.images?.[idx] || property?.images?.[0];
        return typeof entry === 'string' ? entry : entry?.url;
      });

      const isFrameMode = fitMode === 'frame';
      const landscapeSize =
        isFrameMode || isLandscapeOnly
          ? await getFeedCarouselLandscapeSize(carouselUrls)
          : { width: 1080, height: 1350, hasMixedLandscape: false, hasVertical: false };

      const targetW = 1080;
      const targetH = isLandscapeOnly ? landscapeSize.height : 1350;
      const photoH = isFrameMode ? Math.max(566, Math.min(810, landscapeSize.height)) : targetH;
      const serverFit = isFrameMode ? 'frame' : 'cover';

      for (let i = 0; i < maxImages; i++) {
        const rawImgUrl = carouselUrls[i];
        const isCleanFrame = isFrameMode && !effectiveShowLogo && !effectiveShowDetails;
        const imageBase64 = !rawImgUrl
          ? null
          : isLandscapeOnly
            ? await processImageInBrowser(rawImgUrl, targetW, targetH, { fit: 'auto' })
            : isCleanFrame
              ? i === 0
                ? await processImageInBrowser(rawImgUrl, targetW, targetH, { fit: 'cover' })
                : await processFramedBlurImageInBrowser(rawImgUrl, targetW, targetH, photoH, { fit: 'auto' })
              : await processImageInBrowser(rawImgUrl, targetW, isFrameMode ? photoH : targetH, {
                  fit: isFrameMode ? 'auto' : 'cover',
                });

        let file = null;

        if (!effectiveShowLogo && !effectiveShowDetails && imageBase64) {
          const directRes = await fetch(imageBase64);
          const directBlob = await directRes.blob();
          file = new File([directBlob], `carrusel-${i + 1}.jpg`, { type: 'image/jpeg' });
        } else {
          const params = new URLSearchParams({
            index: String(i),
            logo: effectiveShowLogo ? '1' : '0',
            details: effectiveShowDetails ? '1' : '0',
            fit: serverFit,
            h: String(targetH),
            ph: String(photoH),
          });
          const url = `/api/feed/${propertyId}?${params.toString()}`;
          const response = imageBase64
            ? await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageBase64 }),
              })
            : await fetch(url);

          if (!response.ok) {
            throw new Error(`Error en foto ${i + 1}`);
          }

          const blob = await response.blob();
          let jpegBlob = await convertBlobToJpeg(blob, targetW, targetH, 0.92);
          if (!jpegBlob) {
            await new Promise((r) => setTimeout(r, 150));
            jpegBlob = await convertBlobToJpeg(blob, targetW, targetH, 0.92);
          }
          file = jpegBlob
            ? new File([jpegBlob], `carrusel-${i + 1}.jpg`, { type: 'image/jpeg' })
            : new File([blob], `carrusel-${i + 1}.png`, { type: 'image/png' });
        }

        generatedFiles.push(file);
        setProgress(i + 1);

        if (i < maxImages - 1) {
          await new Promise((r) => setTimeout(r, 40));
        }
      }

      setFilesToShare(generatedFiles);
      setStatus('ready');

      const caption = buildFeedCaption(property);
      let copiedAuto = false;
      if (typeof navigator !== 'undefined' && navigator.clipboard && caption) {
        try {
          await navigator.clipboard.writeText(caption);
          copiedAuto = true;
          setCaptionCopied(true);
        } catch {
          copiedAuto = false;
        }
      }

      const readyMessage = isLandscapeOnly
        ? copiedAuto
          ? '¡Carrusel solo apaisado listo y texto copiado! En Instagram tocá < > en la primera foto para mantener el formato apaisado.'
          : '¡Carrusel solo apaisado listo! Podés copiar el texto abajo antes de publicar.'
        : isFrameMode
          ? copiedAuto
            ? '¡Carrusel apaisado (marco 4:5) listo y texto copiado! En Instagram tocá Vertical (< >) en CADA lámina.'
            : '¡Carrusel apaisado (marco 4:5) listo! Podés copiar el texto abajo antes de publicar.'
          : copiedAuto
            ? '¡Carrusel 4:5 listo y texto copiado! En Instagram tocá Vertical (< >) en CADA lámina.'
            : '¡Carrusel 4:5 listo! Podés copiar el texto abajo antes de publicar.';

      toast.success(readyMessage, { autoClose: 8000 });
    } catch (error) {
      console.error(error);
      toast.error('Hubo un error al preparar el carrusel.');
      setStatus('idle');
    }
  };

  const handleCopyCaption = async () => {
    const caption = buildFeedCaption(property);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(caption);
        setCaptionCopied(true);
        toast.success('Texto del post copiado al portapapeles');
      } else {
        throw new Error('Portapapeles no soportado');
      }
    } catch {
      toast.error('No se pudo copiar automáticamente. Tocá para reintentar.');
    }
  };

  const handleShare = async () => {
    try {
      const caption = buildFeedCaption(property);

      if (navigator.canShare && navigator.canShare({ files: filesToShare })) {
        await navigator.share({
          files: filesToShare,
          title: 'Carrusel de Propiedad',
          text: caption,
        });
        setStatus('idle');
        setFilesToShare([]);
        setCaptionCopied(false);
      } else {
        if (!captionCopied && typeof navigator !== 'undefined' && navigator.clipboard) {
          try {
            await navigator.clipboard.writeText(caption);
            setCaptionCopied(true);
          } catch {}
        }
        toast.warning('Tu navegador no soporta compartir directamente. Usa un celular.');
        setStatus('idle');
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Error sharing', error);
        toast.error(`Error al compartir: ${error.message}`);
      }
    }
  };

  return (
    <div className="mt-3 space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <FeedToggleSwitch
          label="Logo en foto"
          checked={effectiveShowLogo}
          disabled={disabled || status === 'preparing' || isLandscapeOnly}
          isDark={isDark}
          onChange={handleToggleOption(setShowLogo)}
        />
        <FeedToggleSwitch
          label="Textos en foto"
          checked={effectiveShowDetails}
          disabled={disabled || status === 'preparing' || isLandscapeOnly}
          isDark={isDark}
          onChange={handleToggleOption(setShowDetails)}
        />
      </div>

      <div
        role="group"
        aria-label="Encuadre de imagen para Feed"
        className={`grid grid-cols-3 gap-1 p-1 border ${
          isDark
            ? 'bg-[#181818] border-[#333]'
            : 'bg-gray-100 border-gray-200'
        }`}
      >
        <button
          type="button"
          disabled={disabled || status === 'preparing'}
          aria-pressed={fitMode === 'cover'}
          onClick={handleSelectFitMode('cover')}
          className={`px-1.5 py-1.5 text-[11px] sm:text-[12px] leading-tight font-semibold transition-colors disabled:opacity-50 ${
            fitMode === 'cover'
              ? 'bg-[var(--color-brand)] text-white shadow-sm'
              : isDark
                ? 'text-zinc-300 hover:bg-[#242424]'
                : 'text-gray-600 hover:bg-gray-200/70'
          }`}
        >
          Ampliar (4:5)
        </button>
        <button
          type="button"
          disabled={disabled || status === 'preparing'}
          aria-pressed={fitMode === 'frame'}
          onClick={handleSelectFitMode('frame')}
          className={`px-1.5 py-1.5 text-[11px] sm:text-[12px] leading-tight font-semibold transition-colors disabled:opacity-50 ${
            fitMode === 'frame'
              ? 'bg-[var(--color-brand)] text-white shadow-sm'
              : isDark
                ? 'text-zinc-300 hover:bg-[#242424]'
                : 'text-gray-600 hover:bg-gray-200/70'
          }`}
        >
          Apaisado (marco)
        </button>
        <button
          type="button"
          disabled={disabled || status === 'preparing'}
          aria-pressed={fitMode === 'landscape'}
          onClick={handleSelectFitMode('landscape')}
          className={`px-1.5 py-1.5 text-[11px] sm:text-[12px] leading-tight font-semibold transition-colors disabled:opacity-50 ${
            fitMode === 'landscape'
              ? 'bg-[var(--color-brand)] text-white shadow-sm'
              : isDark
                ? 'text-zinc-300 hover:bg-[#242424]'
                : 'text-gray-600 hover:bg-gray-200/70'
          }`}
        >
          Solo apaisado
        </button>
      </div>

      {status === 'ready' ? (
        <div className="space-y-2">
          <button
            onClick={handleShare}
            className="w-full flex items-center justify-center gap-2 text-[13px] font-bold uppercase tracking-wider text-white bg-green-600 border-2 border-green-600 hover:bg-green-700 transition-colors py-3 px-6"
          >
            <Share className="w-5 h-5" />
            Compartir a Instagram
          </button>

          <button
            type="button"
            onClick={handleCopyCaption}
            className={`w-full flex items-center justify-center gap-2 text-[12px] font-semibold border transition-colors py-2.5 px-4 ${
              isDark
                ? 'text-zinc-200 bg-[#222] hover:bg-[#2c2c2c] border-[#3a3a3a]'
                : 'text-gray-700 bg-gray-100 hover:bg-gray-200 border-gray-300'
            }`}
          >
            {captionCopied ? (
              <>
                <Check className={`w-4 h-4 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
                <span className={`${isDark ? 'text-green-400' : 'text-green-700'} font-bold`}>¡Texto del post Copiado!</span>
              </>
            ) : (
              <>
                <Copy className={`w-4 h-4 ${isDark ? 'text-zinc-400' : 'text-gray-600'}`} />
                <span>Copiar texto del post</span>
              </>
            )}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handlePrepare}
          disabled={disabled || status === 'preparing'}
          className="w-full flex items-center justify-center gap-2 text-[13px] font-bold uppercase tracking-wider text-[var(--color-brand)] bg-transparent border-2 border-[var(--color-brand)] hover:bg-[var(--color-brand)] hover:text-white transition-colors py-3 px-6 disabled:opacity-50 disabled:cursor-wait"
        >
          {status === 'preparing' ? (
            <>Generando foto {progress} de {maxImages}...</>
          ) : (
            <>
              <Layers className="w-5 h-5" />
              Preparar Carrusel ({maxImages} fotos)
            </>
          )}
        </button>
      )}
    </div>
  );
}
