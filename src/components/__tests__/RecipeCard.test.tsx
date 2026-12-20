import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RecipeCard } from '../RecipeCard';
import type { Recipe } from '../../types/recipe';

const mockRecipe: Recipe = {
  id: 'starter-mix-veg',
  ownerId: 'local',
  title: 'Mix Vegetable Curry',
  subtitle: 'Seasonal vegetables simmered in warm masala',
  category: 'Dinner',
  prepMinutes: 15,
  cookMinutes: 25,
  servings: 4,
  difficulty: 'Moderate',
  photoKey: 'mix_veg',
  photoUrl: '',
  cardTone: 'sage',
  ingredients: [
    { amount: '2', unit: '', name: 'carrots' },
    { amount: '1', unit: 'cup', name: 'peas' },
  ],
  steps: ['Cook vegetables gently until tender.'],
  notes: '',
  source: '',
  collectionId: '',
  isFavorite: false,
  timesCooked: 2,
};

describe('RecipeCard', () => {
  it('opens details, toggles favourite, and triggers edit', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onEdit = vi.fn();
    const onToggleFavorite = vi.fn();

    render(
      <RecipeCard
        recipe={mockRecipe}
        notebookName="Weeknights"
        onOpen={onOpen}
        onEdit={onEdit}
        onToggleFavorite={onToggleFavorite}
      />
    );

    expect(screen.getByRole('heading', { name: 'Mix Vegetable Curry' })).toBeInTheDocument();
    expect(screen.getByText('Weeknights')).toBeInTheDocument();
    expect(screen.getByText(/Medium/i)).toBeInTheDocument();
    expect(screen.getByText(/Made 2×/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Open recipe: Mix Vegetable Curry/i }));
    expect(onOpen).toHaveBeenCalledWith(mockRecipe);

    await user.click(screen.getByRole('button', { name: /Save to favourites/i }));
    expect(onToggleFavorite).toHaveBeenCalledWith(mockRecipe);

    await user.click(screen.getByRole('button', { name: /Edit Mix Vegetable Curry/i }));
    expect(onEdit).toHaveBeenCalledWith(mockRecipe);
  });

  it('adds missing ingredients to the market list from search summary', async () => {
    const user = userEvent.setup();
    const onAddMissing = vi.fn().mockResolvedValue({ addedCount: 1, mergedCount: 0 });

    render(
      <RecipeCard
        recipe={mockRecipe}
        matchSummary={{
          haveCount: 1,
          totalCount: 2,
          missingCount: 1,
          missingPreview: 'peas',
          missingLines: ['1 cup peas'],
        }}
        onAddMissingToGroceries={onAddMissing}
        onOpen={vi.fn()}
        onEdit={vi.fn()}
        onToggleFavorite={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /Add 1 missing to list/i }));
    expect(onAddMissing).toHaveBeenCalledWith(['1 cup peas'], 'Mix Vegetable Curry');
  });
});
