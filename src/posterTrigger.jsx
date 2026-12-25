import { Suspense, lazy, useState } from 'react';
import { ImageDown } from 'lucide-react';
import { useLocale } from './locale.jsx';
import './poster.css';

const PosterModal = lazy(() => import('./posterModal.jsx'));

export function PosterButton({ spec, label, variant = 'secondary', className = '' }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const btnClass =
    variant === 'hero'
      ? `poster-trigger-hero ${className}`.trim()
      : variant === 'primary'
        ? `button poster-trigger ${className}`.trim()
        : `button secondary poster-trigger ${className}`.trim();

  return (
    <>
      <button
        type="button"
        className={btnClass}
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
      >
        <ImageDown size={15} aria-hidden="true" />
        <span>{label || t('Export poster', '生成海报')}</span>
      </button>
      {mounted && (
        <Suspense fallback={null}>
          <PosterModal open={open} onClose={() => setOpen(false)} spec={spec} />
        </Suspense>
      )}
    </>
  );
}
