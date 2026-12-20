import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CookingModeModal } from '../CookingModeModal';
import type { Recipe } from '../../types/recipe';

const mockRecipe: Recipe = {
  id: 'rec-cook-1',
  ownerId: 'local',
  title: 'Chicken Karahi',
  subtitle: 'Ginger and tomato skillet',
  category: 'Dinner',
  prepMinutes: 15,
  cookMinutes: 30,
  servings: 4,
  difficulty: 'Easy',
  photoKey: 'none',
  photoUrl: '',
  cardTone: 'oat',
  ingredients: [
    { amount: '500', unit: 'g', name: 'chicken' },
    { amount: '4', unit: '', name: 'tomatoes' },
  ],
  steps: [
    'Sear the chicken over high heat.',
    'Simmer with tomatoes for 12 minutes until glossy.',
  ],
  notes: '',
  source: '',
  collectionId: '',
  isFavorite: false,
  timesCooked: 0,
};

describe('CookingModeModal', () => {
  it('navigates steps with buttons and arrow keys, toggles ingredients, and finishes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onComplete = vi.fn();

    render(
      <CookingModeModal
        recipe={mockRecipe}
        targetServings={4}
        onClose={onClose}
        onComplete={onComplete}
      />
    );

    expect(screen.getByText(/Step 1 of 2/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Ingredients/i }));
    expect(screen.getByText('chicken')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next step/i }));
    expect(screen.getByText(/Step 2 of 2/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start 12 min timer/i })).toBeInTheDocument();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByText(/Step 1 of 2/i)).toBeInTheDocument();

    await user.keyboard('{ArrowRight}');
    await user.click(screen.getByRole('button', { name: /Finish & mark as made/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('starts a custom timer and adds +1m', async () => {
    const user = userEvent.setup();

    render(
      <CookingModeModal
        recipe={mockRecipe}
        targetServings={4}
        onClose={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    await user.type(screen.getByLabelText('Custom timer minutes'), '3');
    await user.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByRole('status')).toHaveTextContent('03:00');

    await user.click(screen.getByRole('button', { name: /Add one minute/i }));
    expect(screen.getByRole('status')).toHaveTextContent('04:00');
  });
});
