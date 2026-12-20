import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RecipeReviewsSection } from '../RecipeReviewsSection';
import type { RecipeReview } from '../../types/recipe';

const sampleReview: RecipeReview = {
  id: 'rev-1',
  ownerId: 'local',
  recipeId: 'r-1',
  rating: 4,
  comment: 'Great spice balance!',
  authorName: 'Amina',
  createdAt: Date.now() - 10_000,
  updatedAt: Date.now() - 10_000,
};

describe('RecipeReviewsSection', () => {
  it('renders empty state and validates missing star rating', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue(undefined);

    render(
      <RecipeReviewsSection
        reviews={[]}
        defaultAuthorName="Amina"
        isCloudSynced={false}
        onAddReview={onAdd}
        onUpdateReview={vi.fn()}
        onDeleteReview={vi.fn()}
      />
    );

    expect(screen.getByText(/No ratings yet/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Post review/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Choose a star rating/i);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('submits a new star rating and supports keyboard selection', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue(undefined);

    render(
      <RecipeReviewsSection
        reviews={[]}
        defaultAuthorName="Amina"
        isCloudSynced={true}
        onAddReview={onAdd}
        onUpdateReview={vi.fn()}
        onDeleteReview={vi.fn()}
      />
    );

    const fourStars = screen.getByRole('radio', { name: '4 stars' });
    await user.click(fourStars);
    await user.keyboard('{ArrowRight}');
    await user.type(screen.getByPlaceholderText(/How did it turn out/i), 'So comforting!');
    await user.click(screen.getByRole('button', { name: /Post review/i }));

    expect(onAdd).toHaveBeenCalledWith({
      rating: 5,
      comment: 'So comforting!',
      authorName: 'Amina',
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/saved/i);
  });

  it('allows editing and deleting an existing review with inline confirm', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn().mockResolvedValue(undefined);
    const onDelete = vi.fn().mockResolvedValue(undefined);

    render(
      <RecipeReviewsSection
        reviews={[sampleReview]}
        defaultAuthorName="Amina"
        isCloudSynced={false}
        onAddReview={vi.fn()}
        onUpdateReview={onUpdate}
        onDeleteReview={onDelete}
      />
    );

    expect(screen.getByText('4.0')).toBeInTheDocument();
    expect(screen.getByText('Great spice balance!')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit review' }));
    const editBox = screen.getByLabelText('Edit review comment');
    await user.clear(editBox);
    await user.type(editBox, 'Even better the next day');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onUpdate).toHaveBeenCalledWith(sampleReview, {
      rating: 4,
      comment: 'Even better the next day',
    });

    await user.click(screen.getByRole('button', { name: 'Delete review' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledWith(sampleReview);
  });
});
