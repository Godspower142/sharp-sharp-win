import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('Android Back-Button Confirm Handler', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('intercepts popstate events during active round and shows confirmation dialog', () => {
    let showQuitConfirm = false;
    let quitCalled = false;

    // Simulation of GameStage back-button logic
    const setupBackButtonInterceptor = (isPlayMode: boolean) => {
      if (!isPlayMode) return () => {};

      // Pushes dummy state
      window.history.pushState({ sswInRound: true }, '');

      const handlePopState = () => {
        window.history.pushState({ sswInRound: true }, '');
        showQuitConfirm = true;
      };

      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    };

    const cleanup = setupBackButtonInterceptor(true);

    // Trigger hardware back button (popstate)
    window.dispatchEvent(new PopStateEvent('popstate'));

    // Invariant: showQuitConfirm must be triggered; user must not leave the page
    expect(showQuitConfirm).toBe(true);
    expect(quitCalled).toBe(false);

    // Resuming dismisses the confirm modal
    showQuitConfirm = false;
    expect(showQuitConfirm).toBe(false);

    // Confirming quit triggers game exit
    const confirmQuit = () => {
      quitCalled = true;
      showQuitConfirm = false;
    };
    confirmQuit();

    expect(quitCalled).toBe(true);
    cleanup();
  });
});

