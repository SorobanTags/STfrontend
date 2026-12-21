import { describe, it, expect, vi } from 'vitest';
import { createRef, useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { FilterDrawer } from './FilterDrawer';

vi.mock('./FilterPanel', () => ({
  FilterPanel: () => <button type="button">Category filter</button>,
}));

const courses: never[] = [];

describe('FilterDrawer', () => {
  it('keeps the closed drawer inert and exposes it as a hidden dialog', () => {
    const { container } = render(
      <FilterDrawer open={false} onClose={vi.fn()} courses={courses} resultCount={3} />,
    );

    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('aria-hidden', 'true');
    expect(root).toHaveAttribute('inert');
    expect(screen.getByRole('dialog', { name: 'Filter courses', hidden: true })).toBeInTheDocument();
  });

  it('moves focus into the drawer, traps Tab, and returns focus to the trigger on Escape', async () => {
    function Harness() {
      const triggerRef = createRef<HTMLButtonElement>();
      const [open, setOpen] = useState(false);
      return (
        <>
          <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
            Show Filters
          </button>
          <FilterDrawer
            open={open}
            onClose={() => setOpen(false)}
            courses={courses}
            resultCount={3}
            triggerRef={triggerRef}
          />
        </>
      );
    }

    render(<Harness />);

    const trigger = screen.getByRole('button', { name: 'Show Filters' });
    const root = trigger.nextElementSibling as HTMLElement;
    expect(root).toHaveAttribute('inert');

    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Filter courses' });
    const closeButton = within(dialog).getByRole('button', { name: 'Close filters' });
    await waitFor(() => expect(closeButton).toHaveFocus());
    expect(root).not.toHaveAttribute('inert');

    const applyButton = within(dialog).getByRole('button', { name: 'Show 3 results' });
    applyButton.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(applyButton).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(screen.getByRole('dialog', { name: 'Filter courses', hidden: true })).toBeInTheDocument();
  });
});

