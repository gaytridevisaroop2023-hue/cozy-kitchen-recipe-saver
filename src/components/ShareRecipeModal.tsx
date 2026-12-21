import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Link2, RefreshCw, Share2, Trash2, X } from 'lucide-react';
import type { Recipe, SharedRecipe } from '../types/recipe';
import { isUploadedPhotoKey } from '../lib/imageStore';
import {
  buildCloudShareUrl,
  buildLocalShareUrl,
  buildReadableRecipeText,
  copyToClipboard,
} from '../lib/share';

interface ShareRecipeModalProps {
  recipe: Recipe;
  authorName: string;
  cloudEnabled: boolean;
  existingShare?: SharedRecipe | null;
  onCreateOrUpdateShare: (recipe: Recipe) => Promise<string>;
  onRevokeShare: (shareId: string) => Promise<void>;
  onClose: () => void;
}

export function ShareRecipeModal({
  recipe,
  authorName,
  cloudEnabled,
  existingShare,
  onCreateOrUpdateShare,
  onRevokeShare,
  onClose,
}: ShareRecipeModalProps) {
  const [shareId, setShareId] = useState<string>(existingShare?.shareId ?? '');
  const [busy, setBusy] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setShareId(existingShare?.shareId ?? '');
  }, [existingShare?.shareId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const shareUrl = useMemo(() => {
    if (cloudEnabled) {
      return shareId ? buildCloudShareUrl(shareId) : '';
    }
    return buildLocalShareUrl(recipe, authorName);
  }, [cloudEnabled, shareId, recipe, authorName]);

  const hasLocalUpload = isUploadedPhotoKey(recipe.photoKey) && !recipe.photoUrl;

  const handleGenerateOrUpdate = async () => {
    setError(null);
    setBusy(true);
    try {
      const id = await onCreateOrUpdateShare(recipe);
      setShareId(id);
      const ok = await copyToClipboard(buildCloudShareUrl(id));
      if (ok) {
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 2400);
      }
    } catch {
      setError('Could not create a shareable link right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    } else {
      setError('Please select and copy the link manually.');
    }
  };

  const handleCopyText = async () => {
    setError(null);
    const text = buildReadableRecipeText(recipe, shareUrl || undefined);
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2400);
    } else {
      setError('Could not copy recipe text right now. Please try again.');
    }
  };

  const handleRevoke = async () => {
    if (!shareId) return;
    setError(null);
    setRevoking(true);
    try {
      await onRevokeShare(shareId);
      setShareId('');
    } catch {
      setError('Could not remove the shared link right now.');
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-espresso/55 backdrop-blur-sm sm:p-6 animate-soft-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-milk rounded-t-3xl sm:rounded-3xl border border-walnut-line shadow-[0_24px_60px_-24px_rgba(42,30,22,0.34)] overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-4 border-b border-walnut-line/80 bg-cream/60">
          <div className="min-w-0">
            <div className="font-display-soft text-xs text-roast flex items-center gap-1.5 mb-0.5">
              <Share2 className="w-3.5 h-3.5" />
              Share recipe
            </div>
            <h2
              id="share-modal-title"
              className="font-display text-xl font-semibold text-espresso leading-snug truncate"
            >
              {recipe.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-h-[38px] min-w-[38px] -mr-2 rounded-xl flex items-center justify-center text-umber hover:bg-oat cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#F8E9E6] text-[#7A241C] text-xs border border-[#EBCBC5]"
            >
              {error}
            </div>
          )}

          <p className="text-xs sm:text-[13px] text-umber leading-relaxed">
            {cloudEnabled
              ? 'Anyone with this link can view a read-only copy of this recipe. Your private recipe box and other recipes remain completely private.'
              : 'This link carries a read-only copy of your recipe so friends can open it directly without signing in.'}
          </p>

          {hasLocalUpload && (
            <p className="text-[11px] text-muted bg-cream border border-walnut-line/70 rounded-xl px-3 py-2">
              Photos uploaded from this device stay private to your browser. Viewers will see a clean warm cafe title card instead.
            </p>
          )}

          {/* Share Link Input / Action */}
          {cloudEnabled && !shareId ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleGenerateOrUpdate}
              className="w-full min-h-[46px] px-4 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Link2 className="w-4 h-4" />
              {busy ? 'Creating link...' : 'Create shareable link'}
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-stretch gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  aria-label="Shareable recipe link"
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-cream border border-walnut-line text-xs text-espresso truncate"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="min-h-[44px] px-4 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? 'Copied' : 'Copy'}
                </button>
              </div>

              {cloudEnabled && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGenerateOrUpdate}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-oat hover:bg-beige text-espresso text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                    {busy ? 'Updating...' : 'Update shared copy'}
                  </button>

                  <button
                    type="button"
                    disabled={revoking}
                    onClick={handleRevoke}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl text-muted hover:text-[#8F2D24] text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {revoking ? 'Removing...' : 'Stop sharing'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Plain text copy fallback */}
          <div className="pt-3 border-t border-walnut-line/80 flex items-center justify-between gap-2">
            <span className="text-xs text-muted">Want to paste in a message?</span>
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-cream hover:bg-oat border border-walnut-line text-espresso text-xs font-medium transition-colors cursor-pointer"
            >
              {copiedText ? <Check className="w-3.5 h-3.5 text-sage" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedText ? 'Copied text' : 'Copy recipe text'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
