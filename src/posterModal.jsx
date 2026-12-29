import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, ImagePlus, Share2, X } from 'lucide-react';
import { useLocale } from './locale.jsx';
import { POSTER_FORMATS, POSTER_PHOTOS, POSTER_THEMES, renderPosterBlob } from './poster.js';
import { Dialog, Segment } from './ui.jsx';
import './poster.css';

export default function PosterModal({ open, onClose, spec }) {
  const { lang, t } = useLocale();

  const [format, setFormat] = useState('3:4');
  const [theme, setTheme] = useState('broadsheet');
  const [photoId, setPhotoId] = useState('auto');
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const [customPhotoName, setCustomPhotoName] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [renderedBlob, setRenderedBlob] = useState(null);
  const [filename, setFilename] = useState('lewis-hamilton-poster.png');
  const [rendering, setRendering] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusError, setStatusError] = useState(false);
  const [copied, setCopied] = useState(false);
  const previewUrlRef = useRef('');
  const customPhotoRef = useRef('');
  const fileInputRef = useRef(null);

  const specKey = JSON.stringify(spec || { kind: 'career' });
  const stableSpec = useMemo(() => JSON.parse(specKey), [specKey]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setRendering(true);
    setRenderedBlob(null);
    setCopied(false);
    setStatusMsg('');
    setStatusError(false);

    renderPosterBlob(
      stableSpec,
      { format, theme, showPhoto: photoId !== 'none', photoId, customPhotoUrl },
      lang
    )
      .then(({ blob, payload }) => {
        if (cancelled || !blob) return;
        const nextUrl = URL.createObjectURL(blob);
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = nextUrl;
        setPreviewUrl(nextUrl);
        const { graphic, title, detail, hero } = payload;
        const weekend = graphic.type === 'weekend';
        setPreviewText([
          title, detail, graphic.win,
          ...(weekend ? [
            t('Qualifying ', '排位赛 ') + graphic.qualifying,
            t('GP grid ', '正赛发车 ') + graphic.grid,
            t('GP result ', '正赛结果 ') + graphic.finish,
            t('GP points ', '正赛积分 ') + graphic.gpPoints,
            graphic.sprint && t('Sprint ', '冲刺赛 ') + graphic.sprint.finish + ' · ' + graphic.sprint.points + t(' pts', ' 分'),
            graphic.sprint && t('Weekend points ', '周末积分 ') + graphic.points,
            graphic.summary, graphic.awards
          ] : [hero.value + ' ' + hero.unit]), payload.note
        ].filter(Boolean).join(' · '));
        setRenderedBlob(blob);
        setFilename(payload.filename || 'lewis-hamilton-poster.png');
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewUrl('');
          setStatusMsg(t('Failed to render poster preview.', '海报生成失败，请重试。'));
          setStatusError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => { cancelled = true; };
  }, [open, stableSpec, format, theme, photoId, customPhotoUrl, lang]);

  useEffect(() => () => {
    if (previewUrlRef.current) { URL.revokeObjectURL(previewUrlRef.current); previewUrlRef.current = ''; }
    if (customPhotoRef.current) { URL.revokeObjectURL(customPhotoRef.current); customPhotoRef.current = ''; }
  }, []);

  const handleUploadPhoto = event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (customPhotoRef.current) URL.revokeObjectURL(customPhotoRef.current);
    customPhotoRef.current = url;
    setCustomPhotoUrl(url);
    setCustomPhotoName(file.name);
    setPhotoId('custom');
  };

  const clearCustomPhoto = (nextPhotoId = 'auto') => {
    if (customPhotoRef.current) { URL.revokeObjectURL(customPhotoRef.current); customPhotoRef.current = ''; }
    setCustomPhotoUrl('');
    setCustomPhotoName('');
    setPhotoId(nextPhotoId);
  };

  const canCopy = typeof navigator !== 'undefined' && typeof ClipboardItem !== 'undefined' && Boolean(navigator.clipboard?.write);
  const canShareFiles = useMemo(() => {
    if (typeof navigator === 'undefined' || !navigator.share || !navigator.canShare || !renderedBlob) return false;
    try {
      const f = new File([renderedBlob], filename, { type: 'image/png' });
      return navigator.canShare({ files: [f] });
    } catch {
      return false;
    }
  }, [renderedBlob, filename]);

  const handleDownload = () => {
    if (!renderedBlob) return;
    const url = URL.createObjectURL(renderedBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusError(false);
    setCopied(false);
    setStatusMsg(t('Poster PNG downloaded.', '已下载高清 PNG 海报。'));
  };

  const handleCopy = async () => {
    if (!renderedBlob || !canCopy) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': renderedBlob })]);
      setStatusError(false);
      setCopied(true);
      setStatusMsg(t('Poster image copied to clipboard.', '海报图片已复制到剪贴板。'));
    } catch {
      setStatusError(true);
      setCopied(false);
      setStatusMsg(t('Clipboard copy was blocked by browser.', '当前浏览器限制直接复制图片，请点击下载保存。'));
    }
  };

  const handleShare = async () => {
    if (!renderedBlob || !canShareFiles) return;
    try {
      const file = new File([renderedBlob], filename, { type: 'image/png' });
      await navigator.share({ title: t('Lewis Hamilton Data Poster', 'Lewis Hamilton 数据海报'), files: [file] });
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        setStatusError(true);
        setStatusMsg(t('System share unavailable.', '系统分享未成功，请点击下载 PNG。'));
      }
    }
  };

  const formatItems = useMemo(() => POSTER_FORMATS.map(f => [f.id, t(f.label[0], f.label[1])]), [t]);
  const themeItems = useMemo(() => POSTER_THEMES.map(th => [th.id, t(th.label[0], th.label[1])]), [t]);

  return (
    <Dialog open={open} close={onClose} className="poster-modal" title={t('Export Data Poster', '导出数据海报')}>
      <div className="poster-studio">
        <div className="poster-stage">
          {previewUrl ? (
            <img className="poster-preview-img" src={previewUrl} alt={previewText} />
          ) : (
            <div className="poster-loading">
              {statusError ? statusMsg : rendering ? t('Rendering high-resolution poster…', '正在生成高清数据海报…') : t('Preparing preview…', '准备预览中…')}
            </div>
          )}
        </div>
        <div className="poster-controls">
          <div className="poster-control-group">
            <span className="poster-control-label">{t('Aspect Ratio', '海报画幅比例')}</span>
            <Segment label={t('Aspect ratio', '画幅比例')} items={formatItems} value={format} onChange={setFormat} />
          </div>
          <div className="poster-control-group">
            <span className="poster-control-label">{t('Visual Theme', '视觉风格')}</span>
            <Segment label={t('Visual theme', '视觉风格')} items={themeItems} value={theme} onChange={setTheme} />
          </div>
          <div className="poster-control-group">
            <span className="poster-control-label">{t('Poster Photo', '海报配图')}</span>
            <div className="poster-photo-grid" role="group" aria-label={t('Poster photo presets', '海报配图选择')}>
              <button type="button" className="poster-photo-chip" aria-pressed={photoId === 'auto' && !customPhotoUrl} onClick={() => clearCustomPhoto('auto')}>
                {t('Recommended', '默认推荐')}
              </button>
              {POSTER_PHOTOS.map(p => (
                <button key={p.id} type="button" className="poster-photo-chip" aria-pressed={photoId === p.id && !customPhotoUrl} onClick={() => clearCustomPhoto(p.id)}>
                  {t(p.label[0], p.label[1])}
                </button>
              ))}
              <button type="button" className="poster-photo-chip" aria-pressed={photoId === 'none'} onClick={() => clearCustomPhoto('none')}>
                {t('Type Only', '纯排版无图')}
              </button>
            </div>
            <div className="poster-upload-row">
              <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleUploadPhoto} />
              <button type="button" className="poster-upload-btn" onClick={() => fileInputRef.current?.click()}>
                <ImagePlus size={14} aria-hidden="true" />
                <span>{t('Upload custom photo', '上传本地配图')}</span>
              </button>
              {customPhotoName && <>
                <span className="poster-upload-name" title={customPhotoName}>{customPhotoName}</span>
                <button type="button" className="poster-photo-chip" onClick={() => clearCustomPhoto('auto')} aria-label={t('Clear custom photo', '清除自定义配图')}>
                  <X size={12} aria-hidden="true" />
                </button>
              </>}
            </div>
          </div>
          <div className="poster-actions">
            <button type="button" className="button primary" disabled={!renderedBlob || rendering} onClick={handleDownload}>
              <Download size={16} aria-hidden="true" />{t('Download PNG', '下载高清 PNG 海报')}
            </button>
            {canCopy && (
              <button type="button" className="button secondary" disabled={!renderedBlob || rendering} onClick={handleCopy}>
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {t('Copy Image', '复制海报图片')}
              </button>
            )}
            {canShareFiles && (
              <button type="button" className="button secondary" disabled={!renderedBlob || rendering} onClick={handleShare}>
                <Share2 size={16} aria-hidden="true" />{t('Share via System', '调用系统分享')}
              </button>
            )}
            {statusMsg && <p className={`poster-feedback${statusError ? ' poster-feedback-error' : ''}`} role="status">{statusMsg}</p>}
            <p className="poster-tip">{t('Mobile tip: You can also long-press the poster preview above to save directly to Photos.', '手机端提示：也可直接长按海报预览图保存到相册。')}</p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
