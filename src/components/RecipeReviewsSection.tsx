import { useMemo, useState } from 'react';
import { Pencil, Star, Trash2 } from 'lucide-react';
import type { RecipeReview } from '../types/recipe';

interface RecipeReviewsSectionProps {
  reviews: RecipeReview[];
  defaultAuthorName: string;
  isCloudSynced: boolean;
  onAddReview: (input: { rating: number; comment: string; authorName: string }) => Promise<void>;
  onUpdateReview: (review: RecipeReview, input: { rating: number; comment: string }) => Promise<void>;
  onDeleteReview: (review: RecipeReview) => Promise<void>;
}

const MAX_COMMENT_LENGTH = 600;
const STAR_VALUES = [1, 2, 3, 4, 5] as const;

function formatReviewDate(ms?: number): string {
  if (!ms) return 'Just now';
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

function StarRatingInput({
  value,
  onChange,
  label,
}: {
  value: number;
  onChange: (next: number) => void;
  label: string;
}) {
  const [hoverValue, setHoverValue] = useState(0);
  const displayValue = hoverValue || value;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, star: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(5, star + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(1, star - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(1);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(5);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex items-center gap-1"
      onMouseLeave={() => setHoverValue(0)}
    >
      {STAR_VALUES.map((star) => {
        const filled = star <= displayValue;
        const checked = star === value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            onMouseEnter={() => setHoverValue(star)}
            onClick={() => onChange(star)}
            onKeyDown={(e) => handleKeyDown(e, star)}
            className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center transition-colors hover:bg-oat cursor-pointer focus-visible:outline-offset-0"
          >
            <Star
              className={`w-5 h-5 transition-colors ${
                filled ? 'text-roast' : 'text-muted/50'
              }`}
              fill={filled ? 'currentColor' : 'none'}
              strokeWidth={1.8}
            />
          </button>
        );
      })}
    </div>
  );
}

function StaticStars({ rating }: { rating: number }) {
  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`Rated ${rating} out of 5 stars`}
    >
      {STAR_VALUES.map((star) => (
        <Star
          key={star}
          className={`w-3.5 h-3.5 ${star <= rating ? 'text-roast' : 'text-muted/35'}`}
          fill={star <= rating ? 'currentColor' : 'none'}
          strokeWidth={1.8}
        />
      ))}
    </div>
  );
}

export function RecipeReviewsSection({
  reviews,
  defaultAuthorName,
  isCloudSynced,
  onAddReview,
  onUpdateReview,
  onDeleteReview,
}: RecipeReviewsSectionProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formStatus, setFormStatus] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(0);
  const [editComment, setEditComment] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const sortedReviews = useMemo(
    () =>
      [...reviews].sort(
        (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
      ),
    [reviews]
  );

  const average = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((sum / reviews.length) * 10) / 10;
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormStatus(null);
    if (rating < 1 || rating > 5) {
      setFormError('Choose a star rating before posting your review.');
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await onAddReview({
        rating,
        comment: comment.trim().slice(0, MAX_COMMENT_LENGTH),
        authorName: defaultAuthorName.trim().slice(0, 80) || 'Home Cook',
      });
      setRating(0);
      setComment('');
      setFormStatus('Your review has been saved.');
    } catch {
      setFormError('Could not save your review right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const startEditing = (review: RecipeReview) => {
    setEditingId(review.id);
    setEditRating(review.rating);
    setEditComment(review.comment);
    setEditError(null);
    setConfirmDeleteId(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditRating(0);
    setEditComment('');
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent, review: RecipeReview) => {
    e.preventDefault();
    if (editRating < 1 || editRating > 5) {
      setEditError('Choose a rating between 1 and 5 stars.');
      return;
    }
    setEditError(null);
    setSavingEdit(true);
    try {
      await onUpdateReview(review, {
        rating: editRating,
        comment: editComment.trim().slice(0, MAX_COMMENT_LENGTH),
      });
      cancelEditing();
    } catch {
      setEditError('Could not update your review right now.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async (review: RecipeReview) => {
    setDeletingId(review.id);
    try {
      await onDeleteReview(review);
      setConfirmDeleteId(null);
    } catch {
      setFormError('Could not remove that review right now.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      aria-labelledby="recipe-reviews-heading"
      className="mt-6 p-5 rounded-2xl bg-cream border border-walnut-line space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="recipe-reviews-heading"
            className="font-display-soft text-base font-medium text-roast"
          >
            Ratings &amp; tasting notes
          </h2>
          <p className="text-xs text-muted mt-0.5">
            {isCloudSynced
              ? 'Synced privately to your signed-in account.'
              : 'Saved in this browser — sign in to sync across devices.'}
          </p>
        </div>

        {reviews.length > 0 ? (
          <div className="inline-flex items-center gap-1.5 text-sm text-espresso tabular-nums">
            <Star className="w-4 h-4 text-roast" fill="currentColor" strokeWidth={1.8} />
            <span className="font-semibold">{average.toFixed(1)}</span>
            <span className="text-xs text-muted">
              · {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted">No ratings yet</span>
        )}
      </div>

      {/* Add Review Form */}
      <form onSubmit={handleSubmit} className="no-print space-y-3 p-4 rounded-xl bg-milk border border-walnut-line/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-espresso">Rate this recipe</span>
          <StarRatingInput
            value={rating}
            onChange={(next) => {
              setRating(next);
              if (formError) setFormError(null);
              if (formStatus) setFormStatus(null);
            }}
            label="Rate this recipe"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="review-comment" className="sr-only">
            Tasting notes or review (optional)
          </label>
          <textarea
            id="review-comment"
            rows={2}
            maxLength={MAX_COMMENT_LENGTH}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (formStatus) setFormStatus(null);
            }}
            placeholder="How did it turn out? Share spice tweaks, texture, or pairing notes (optional)..."
            className="w-full p-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso placeholder:text-muted leading-relaxed resize-y"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-muted tabular-nums">
              {comment.length}/{MAX_COMMENT_LENGTH}
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[38px] px-4 rounded-xl bg-espresso-btn hover:bg-espresso-hover text-milk text-xs font-medium transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Post review'}
            </button>
          </div>
        </div>

        {formError && (
          <p role="alert" className="text-xs font-medium text-[#8F2D24]">
            {formError}
          </p>
        )}
        {formStatus && (
          <p role="status" className="text-xs font-medium text-sage">
            {formStatus}
          </p>
        )}
      </form>

      {/* Saved Reviews List */}
      {sortedReviews.length === 0 ? (
        <p className="text-xs sm:text-sm text-muted italic">
          Cooked this dish? Leave your first star rating and note above so you remember how it went.
        </p>
      ) : (
        <ul className="space-y-3">
          {sortedReviews.map((review) => {
            const isEditing = editingId === review.id;
            const isConfirmingDelete = confirmDeleteId === review.id;

            if (isEditing) {
              return (
                <li
                  key={review.id}
                  className="p-4 rounded-xl bg-milk border border-caramel/40 space-y-3"
                >
                  <form onSubmit={(e) => handleSaveEdit(e, review)} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-espresso">Edit your review</span>
                      <StarRatingInput
                        value={editRating}
                        onChange={(next) => {
                          setEditRating(next);
                          if (editError) setEditError(null);
                        }}
                        label="Edit rating"
                      />
                    </div>
                    <textarea
                      rows={3}
                      maxLength={MAX_COMMENT_LENGTH}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                      aria-label="Edit review comment"
                      className="w-full p-3 rounded-xl bg-cream border border-walnut-line text-sm text-espresso leading-relaxed resize-y"
                    />
                    {editError && (
                      <p role="alert" className="text-xs font-medium text-[#8F2D24]">
                        {editError}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="min-h-[34px] px-3 rounded-lg bg-oat hover:bg-beige text-espresso text-xs font-medium cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingEdit}
                        className="min-h-[34px] px-3.5 rounded-lg bg-espresso-btn hover:bg-espresso-hover text-milk text-xs font-medium cursor-pointer disabled:opacity-60"
                      >
                        {savingEdit ? 'Saving...' : 'Save changes'}
                      </button>
                    </div>
                  </form>
                </li>
              );
            }

            return (
              <li
                key={review.id}
                className="p-4 rounded-xl bg-milk border border-walnut-line/75 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StaticStars rating={review.rating} />
                      <span className="text-xs font-semibold text-espresso">
                        {review.authorName || 'Home Cook'}
                      </span>
                      <span className="text-[11px] text-muted tabular-nums">
                        · {formatReviewDate(review.updatedAt || review.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="no-print flex items-center gap-1">
                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingId === review.id}
                          onClick={() => handleConfirmDelete(review)}
                          className="min-h-[30px] px-2.5 rounded-lg bg-[#8F2D24] text-milk text-[11px] font-medium cursor-pointer disabled:opacity-60"
                        >
                          {deletingId === review.id ? 'Removing...' : 'Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[30px] px-2 rounded-lg bg-oat text-espresso text-[11px] font-medium cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEditing(review)}
                          aria-label="Edit review"
                          className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-muted hover:text-espresso hover:bg-oat cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(review.id)}
                          aria-label="Delete review"
                          className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-muted hover:text-[#8F2D24] hover:bg-[#F8E9E6]/60 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {review.comment && (
                  <p className="text-sm text-umber leading-relaxed whitespace-pre-wrap break-words">
                    {review.comment}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
