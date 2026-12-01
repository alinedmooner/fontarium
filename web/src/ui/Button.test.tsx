import { fireEvent, render } from '@solidjs/testing-library';
import { ArrowUpRight, X } from 'lucide';
import { describe, expect, test, vi } from 'vitest';

import { Button, IconButton } from './Button';

describe('<Button />', () => {
  test('renders a primary button by default', () => {
    const { getByRole } = render(() => <Button>Add fonts</Button>);
    const button = getByRole('button', { name: 'Add fonts' });
    expect(button).toHaveClass('al-btn', 'al-btn--primary');
    expect(button).toHaveAttribute('type', 'button');
  });

  test('applies variant, size and full-width modifiers', () => {
    const { getByRole } = render(() => (
      <Button variant="secondary" size="sm" fullWidth>
        Compare
      </Button>
    ));
    expect(getByRole('button')).toHaveClass('al-btn--secondary', 'al-btn--sm', 'al-btn--full');
  });

  test('renders a link when given an href', () => {
    const { getByRole } = render(() => <Button href="/compare">Compare</Button>);
    expect(getByRole('link', { name: 'Compare' })).toHaveAttribute('href', '/compare');
  });

  test('places a trailing icon after the label', () => {
    const { getByRole } = render(() => (
      <Button icon={ArrowUpRight} iconPosition="right">
        Open
      </Button>
    ));
    const button = getByRole('button');
    expect(button.lastElementChild).toHaveClass('al-icon--trail');
  });

  test('shows the loader, is busy and ignores clicks while loading', () => {
    const onClick = vi.fn();
    const { getByRole } = render(() => (
      <Button loading onClick={onClick}>
        Saving
      </Button>
    ));
    const button = getByRole('button', { name: /saving/i });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
    expect(getByRole('status')).toBeInTheDocument();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  test('calls onClick when pressed', () => {
    const onClick = vi.fn();
    const { getByRole } = render(() => <Button onClick={onClick}>Add</Button>);
    fireEvent.click(getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('<IconButton />', () => {
  test('uses its label as accessible name and tooltip', () => {
    const { getByRole } = render(() => <IconButton icon={X} label="Remove font" />);
    const button = getByRole('button', { name: 'Remove font' });
    expect(button).toHaveClass('al-btn', 'al-btn--icon', 'al-btn--ghost');
    expect(button).toHaveAttribute('title', 'Remove font');
  });
});
