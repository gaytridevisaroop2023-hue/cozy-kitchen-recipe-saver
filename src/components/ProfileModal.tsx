import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  LogOut,
  MailWarning,
  Share2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { UnitSystem, UserProfile } from '../types/recipe';

interface ProfileModalProps {
  profile: UserProfile | null;
  displayNameFallback: string;
  email: string;
  emailVerified: boolean;
  totalRecipes: number;
  totalFavorites: number;
  totalCooked: number;
  totalShared: number;
  onSaveProfile: (next: { displayName: string; unitSystem: UnitSystem }) => Promise<void>;
  onSignOut: () => Promise<void>;
  onClose: () => void;
}

export function ProfileModal({
  profile,
  displayNameFallback,
  email,
  emailVerified,
  totalRecipes,
  totalFavorites,
  totalCooked,
  totalShared,
  onSaveProfile,
  onSignOut,
  onClose,
}: ProfileModalProps) {
  const initialName = (profile?.displayName || displayNameFallback || 'Home Cook').trim();
  const [displayName, setDisplayName] = useState(initialName);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(profile?.unitSystem ?? 'us');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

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

  const avatarInitial = (displayName.trim() || email || 'H').charAt(0).toUpperCase();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim().slice(0, 80);
    if (!cleanName) {
      setError('Please enter a display name.');
      return;
    }
    setError(null);
    setSavedNotice(false);
    setSaving(true);
    try {
      await onSaveProfile({ displayName: cleanName, unitSystem });
      setSavedNotice(true);
    } catch {
      setError('Could not save your profile right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-espresso/55 backdrop-blur-sm sm:p-6 animate-soft-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-milk rounded-t-3xl sm:rounded-3xl border border-walnut-line shadow-[0_24px_60px_-24px_rgba(42,30,22,0.34)] overflow-hidden animate-sheet-up max-h-[94vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-6 pt-5 pb-4 flex items-center justify-between gap-4 border-b border-walnut-line/80 bg-cream/60">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-full bg-espresso-btn text-milk font-display text-lg font-semibold flex items-center justify-center shrink-0">
              {avatarInitial}
            </div>
            <div className="min-w-0">
              <h2
                id="profile-modal-title"
                className="font-display text-xl font-semibold text-espresso leading-tight truncate"
              >
                {displayName.trim() || 'Home Cook'}
              </h2>
              <p className="text-xs text-muted truncate mt-0.5">{email || 'Signed-in account'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="min-h-[38px] min-w-[38px] -mr-2 rounded-xl flex items-center justify-center text-umber hover:bg-oat cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Verification Status */}
          <div
            className={`px-3.5 py-2.5 rounded-xl text-xs flex items-center gap-2 border ${
              emailVerified
                ? 'bg-sage-soft/75 border-sage/20 text-sage'
                : 'bg-roast-soft/75 border-roast/20 text-roast'
            }`}
          >
            {emailVerified ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Verified account · Personal recipes stay private and synced.</span>
              </>
            ) : (
              <>
                <MailWarning className="w-4 h-4 shrink-0" />
                <span>Verify your email from the banner to turn on cloud sync.</span>
              </>
            )}
          </div>

          {/* Account Summary Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-cream border border-walnut-line/80">
              <div className="flex items-center justify-between text-xs text-muted mb-1">
                <span>Saved recipes</span>
                <UtensilsCrossed className="w-3.5 h-3.5 text-caramel" />
              </div>
              <div className="font-display text-2xl font-semibold text-espresso tabular-nums">
                {totalRecipes}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-cream border border-walnut-line/80">
              <div className="flex items-center justify-between text-xs text-muted mb-1">
                <span>Favourites</span>
                <Heart className="w-3.5 h-3.5 text-roast" />
              </div>
              <div className="font-display text-2xl font-semibold text-espresso tabular-nums">
                {totalFavorites}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-cream border border-walnut-line/80">
              <div className="flex items-center justify-between text-xs text-muted mb-1">
                <span>Times cooked</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-sage" />
              </div>
              <div className="font-display text-2xl font-semibold text-espresso tabular-nums">
                {totalCooked}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-cream border border-walnut-line/80">
              <div className="flex items-center justify-between text-xs text-muted mb-1">
                <span>Shared links</span>
                <Share2 className="w-3.5 h-3.5 text-umber" />
              </div>
              <div className="font-display text-2xl font-semibold text-espresso tabular-nums">
                {totalShared}
              </div>
            </div>
          </div>

          {/* Editable Profile Details */}
          <form onSubmit={handleSubmit} className="space-y-4 pt-3 border-t border-walnut-line/80">
            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#F8E9E6] text-[#7A241C] text-xs border border-[#EBCBC5]"
              >
                {error}
              </div>
            )}

            {savedNotice && (
              <div
                role="status"
                className="p-3 rounded-xl bg-sage-soft text-sage text-xs border border-sage/20"
              >
                Profile updated.
              </div>
            )}

            <div>
              <label htmlFor="profile-name" className="block text-xs font-semibold text-espresso mb-1.5">
                Kitchen name
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setSavedNotice(false);
                }}
                placeholder="Your name"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted"
              />
            </div>

            <div>
              <label htmlFor="profile-units" className="block text-xs font-semibold text-espresso mb-1.5">
                Preferred measurements
              </label>
              <select
                id="profile-units"
                value={unitSystem}
                onChange={(e) => {
                  setUnitSystem(e.target.value as UnitSystem);
                  setSavedNotice(false);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-cream border border-walnut-line text-sm text-espresso cursor-pointer"
              >
                <option value="us">US (cups, tbsp, oz)</option>
                <option value="metric">Metric (g, ml, kg)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving || !emailVerified}
              className="w-full min-h-[44px] rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-sm font-medium transition-colors cursor-pointer disabled:opacity-55"
            >
              {saving ? 'Saving...' : 'Save profile'}
            </button>
          </form>

          {/* Logout */}
          <div className="pt-3 border-t border-walnut-line/80 flex items-center justify-between gap-3">
            <span className="text-xs text-muted">Done cooking on this device?</span>
            <button
              type="button"
              onClick={async () => {
                await onSignOut();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-oat hover:bg-beige text-espresso text-xs font-medium transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
