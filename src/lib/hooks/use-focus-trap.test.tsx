import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useMobileDrawerFocusTrap } from './use-focus-trap';

function Harness({
  isOpen,
  onClose,
  triggerRef,
}: {
  isOpen: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLElement>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  useMobileDrawerFocusTrap({ isOpen, containerRef, triggerRef, onClose });

  return (
    <div ref={containerRef} role="dialog" aria-modal="true" aria-label="Test drawer">
      <button type="button">First</button>
      <button type="button">Second</button>
    </div>
  );
}

describe('useMobileDrawerFocusTrap', () => {
  it('does not steal focus when mounted closed', () => {
    const triggerRef = { current: null as HTMLElement | null };
    render(
      <>
        <button ref={(el) => { triggerRef.current = el; }} type="button">
          Trigger
        </button>
        <Harness isOpen={false} onClose={vi.fn()} triggerRef={triggerRef} />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Trigger' })).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });

  it('focuses the first control on open, keeps focus across rerenders, and restores on close', async () => {
    const triggerRef = { current: null as HTMLElement | null };
    const firstClose = vi.fn();
    const secondClose = vi.fn();

    const { rerender } = render(
      <>
        <button ref={(el) => { triggerRef.current = el; }} type="button">
          Trigger
        </button>
        <Harness isOpen={false} onClose={firstClose} triggerRef={triggerRef} />
      </>,
    );

    const trigger = screen.getByRole('button', { name: 'Trigger' });
    trigger.focus();

    rerender(
      <>
        <button ref={(el) => { triggerRef.current = el; }} type="button">
          Trigger
        </button>
        <Harness isOpen onClose={firstClose} triggerRef={triggerRef} />
      </>,
    );

    const first = screen.getByRole('button', { name: 'First' });
    const second = screen.getByRole('button', { name: 'Second' });
    await waitFor(() => expect(first).toHaveFocus());

    second.focus();
    rerender(
      <>
        <button ref={(el) => { triggerRef.current = el; }} type="button">
          Trigger
        </button>
        <Harness isOpen onClose={secondClose} triggerRef={triggerRef} />
      </>,
    );
    expect(second).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(secondClose).toHaveBeenCalledTimes(1);
    expect(firstClose).not.toHaveBeenCalled();

    rerender(
      <>
        <button ref={(el) => { triggerRef.current = el; }} type="button">
          Trigger
        </button>
        <Harness isOpen={false} onClose={secondClose} triggerRef={triggerRef} />
      </>,
    );
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('falls back to the previously focused element when no trigger ref is available', async () => {
    const missingTrigger = { current: null as HTMLElement | null };
    const { rerender } = render(
      <>
        <button type="button">Opener</button>
        <Harness isOpen={false} onClose={vi.fn()} triggerRef={missingTrigger} />
      </>,
    );

    const opener = screen.getByRole('button', { name: 'Opener' });
    opener.focus();

    rerender(
      <>
        <button type="button">Opener</button>
        <Harness isOpen onClose={vi.fn()} triggerRef={missingTrigger} />
      </>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: 'First' })).toHaveFocus());

    rerender(
      <>
        <button type="button">Opener</button>
        <Harness isOpen={false} onClose={vi.fn()} triggerRef={missingTrigger} />
      </>,
    );
    await waitFor(() => expect(opener).toHaveFocus());
  });
});
