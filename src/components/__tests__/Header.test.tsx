import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Header } from '../Header';

describe('Header', () => {
  it('renders navigation tabs with live counts and triggers callbacks', async () => {
    const user = userEvent.setup();
    const onSelectTab = vi.fn();
    const onAddRecipe = vi.fn();

    render(
      <Header
        activeTab="recipes"
        onSelectTab={onSelectTab}
        onAddRecipe={onAddRecipe}
        groceryUncheckedCount={4}
        favoritesCount={2}
      />
    );

    expect(screen.getByRole('button', { name: /Cupboard & Crumb/i })).toBeInTheDocument();
    expect(screen.getAllByText('4').length).toBeGreaterThan(0);
    expect(screen.getAllByText('2').length).toBeGreaterThan(0);

    const plannerButtons = screen.getAllByRole('button', { name: /Meal Plan/i });
    await user.click(plannerButtons[0]);
    expect(onSelectTab).toHaveBeenCalledWith('planner');

    await user.click(screen.getByRole('button', { name: /Add Recipe/i }));
    expect(onAddRecipe).toHaveBeenCalledTimes(1);
  });
});
