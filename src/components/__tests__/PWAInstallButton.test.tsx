import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PWAInstallButton } from '../PWAInstallButton';

describe('PWAInstallButton', () => {
  it('shows nothing when browser is not installable and not iOS', () => {
    const { container } = render(<PWAInstallButton />);
    expect(container).toBeEmptyDOMElement();
  });

  it('displays install button and invokes deferred prompt when beforeinstallprompt fires', async () => {
    const user = userEvent.setup();
    const promptSpy = vi.fn().mockResolvedValue(undefined);

    render(<PWAInstallButton />);

    await act(async () => {
      const event = new Event('beforeinstallprompt') as Event & {
        prompt: () => Promise<void>;
        userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
      };
      event.prompt = promptSpy;
      event.userChoice = Promise.resolve({ outcome: 'accepted' });
      window.dispatchEvent(event);
    });

    const btn = screen.getByRole('button', { name: /Install app/i });
    expect(btn).toBeInTheDocument();

    await user.click(btn);
    expect(promptSpy).toHaveBeenCalledTimes(1);
  });
});
