import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GroceriesView } from '../GroceriesView';
import type { GroceryItem } from '../../types/recipe';

describe('GroceriesView', () => {
  it('shows empty state and calls onAddItem with merge feedback', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue({ addedCount: 0, mergedCount: 1 });

    render(
      <GroceriesView
        items={[]}
        onAddItem={onAdd}
        onUpdateItem={vi.fn()}
        onToggleItem={vi.fn()}
        onDeleteItem={vi.fn()}
        onClearChecked={vi.fn()}
        onLoadStarterStaples={vi.fn()}
      />
    );

    expect(screen.getByText(/Your pantry looks well stocked/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Quantity'), '2');
    await user.selectOptions(screen.getByLabelText('Measurement unit'), 'kg');
    await user.type(screen.getByLabelText('Add a market list item'), 'potatoes');
    await user.click(screen.getByRole('button', { name: /^Add$/i }));

    expect(onAdd).toHaveBeenCalledWith('2 kg potatoes');
    expect(await screen.findByRole('status')).toHaveTextContent(/Combined with a matching item/i);
  });

  it('shows combine duplicates button and inline feedback', async () => {
    const user = userEvent.setup();
    const onCombine = vi.fn().mockResolvedValue({ mergedCount: 2 });
    const items: GroceryItem[] = [
      { id: '1', ownerId: 'local', label: '500 g onions', recipeTitle: 'A', checked: false },
      { id: '2', ownerId: 'local', label: '1 kg onion', recipeTitle: 'B', checked: false },
    ];

    render(
      <GroceriesView
        items={items}
        duplicateCount={1}
        onAddItem={vi.fn()}
        onUpdateItem={vi.fn()}
        onToggleItem={vi.fn()}
        onDeleteItem={vi.fn()}
        onClearChecked={vi.fn()}
        onCombineDuplicates={onCombine}
        onLoadStarterStaples={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /Combine duplicates \(1\)/i }));
    expect(onCombine).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('status')).toHaveTextContent(/Combined 2 duplicate entries/i);
  });
});
