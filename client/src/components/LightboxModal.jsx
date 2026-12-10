import { useEffect } from 'react';

export default function LightboxModal({ asset, onClose }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!asset) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-md bg-white border border-zinc-200 overflow-hidden shadow-2xl panel-fade"
      >
        <div className="px-5 py-3.5 bg-[#f5f5f7] border-b border-zinc-200 flex items-center justify-between gap-4">
          <span className="font-sans font-medium text-xs text-zinc-900 truncate">{asset.caption}</span>
          <button
            onClick={onClose}
            className="text-zinc-600 hover:text-zinc-950 font-mono text-xs px-2.5 py-1 rounded-sm bg-white border border-zinc-200"
          >
            ESC / CLOSE
          </button>
        </div>
        <div className="bg-zinc-950 max-h-[78vh] flex items-center justify-center p-4">
          <img src={asset.src} alt="Preview" className="max-h-[72vh] w-auto object-contain rounded-sm" />
        </div>
      </div>
    </div>
  );
}
