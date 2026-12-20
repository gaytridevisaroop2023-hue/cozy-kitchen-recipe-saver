import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MealPlannerView } from '../MealPlannerView';
import type { Recipe } from '../../types/recipe';

const recipes: Recipe[] = [
  {
    id: 'r1',
    ownerId: 'local',
    title: 'Daal Chawal',
    subtitle: 'Comforting lentils and rice',
    category: 'Dinner',
    prepMinutes: 10,
    cookMinutes: 25,
    servings: 4,
    difficulty: 'Easy',
    photoKey: 'daal_chawal',
    photoUrl: '',
    cardTone: 'oat',
    ingredients: [{ amount: '1', unit: 'cup', name: 'yellow lentils' }],
    steps: ['Simmer lentils until soft.'],
    notes: '',
    source: '',
    collectionId: '',
    isFavorite: false,
    timesCooked: 0,
  },
];

describe('MealPlannerView', () => {
  it('shows sync status, assigns a recipe, and supports swapping or removing', async () => {
    const user = userEvent.setup();
    const onAssignSlot = vi.fn();
    const onRemoveSlot = vi.fn();

    const { rerender } = render(
      <MealPlannerView
        recipes={recipes}
        mealPlan={{}}
        isCloudSynced={true}
        onAssignSlot={onAssignSlot}
        onRemoveSlot={onRemoveSlot}
        onClearWeek={vi.fn()}
        onOpenRecipe={vi.fn()}
        onSendWeekToGroceries={vi.fn().mockResolvedValue({ addedCount: 1, mergedCount: 0 })}
      />
    );

    expect(screen.getByText(/Synced across your signed-in devices/i)).toBeInTheDocument();

    const chooseButtons = screen.getAllByRole('button', { name: /Choose recipe/i });
    await user.click(chooseButtons[0]);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Daal Chawal/i }));
    expect(onAssignSlot).toHaveBeenCalledWith('Monday', 'breakfast', 'r1');

    rerender(
      <MealPlannerView
        recipes={recipes}
        mealPlan={{ 'Monday:breakfast': 'r1' }}
        isCloudSynced={false}
        onAssignSlot={onAssignSlot}
        onRemoveSlot={onRemoveSlot}
        onClearWeek={vi.fn()}
        onOpenRecipe={vi.fn()}
        onSendWeekToGroceries={vi.fn().mockResolvedValue({ addedCount: 1, mergedCount: 0 })}
      />
    );

    expect(screen.getByText(/Saved in this browser/i)).toBeInTheDocument();
    expect(screen.getByText('1 meal planned across the week')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Remove Daal Chawal from Monday Breakfast/i }));
    expect(onRemoveSlot).toHaveBeenCalledWith('Monday', 'breakfast');
  });
});
