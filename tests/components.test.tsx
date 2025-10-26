import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/react';
import { Button, Input, Textarea, Badge } from '../src/app/components/common';

describe('Common Components', () => {
  describe('Button', () => {
    it('should render children correctly', () => {
      const { getByText } = render(<Button>Click me</Button>);
      expect(getByText('Click me')).toBeDefined();
    });

    it('should show loading state', () => {
      const { getByText } = render(<Button loading>Click me</Button>);
      expect(getByText('Loading...')).toBeDefined();
    });

    it('should handle click events', () => {
      const onClick = vi.fn();
      const { getByText } = render(<Button onClick={onClick}>Click me</Button>);
      fireEvent.click(getByText('Click me'));
      expect(onClick).toHaveBeenCalled();
    });
  });

  describe('Input', () => {
    it('should handle value changes', () => {
      const onChange = vi.fn();
      const { getByRole } = render(<Input onChange={onChange} />);
      const input = getByRole('textbox');
      fireEvent.change(input, { target: { value: 'test' } });
      expect(onChange).toHaveBeenCalled();
    });

    it('should show error message', () => {
      const { getByText } = render(<Input error="Invalid input" />);
      expect(getByText('Invalid input')).toBeDefined();
    });
  });

  describe('Textarea', () => {
    it('should handle value changes', () => {
      const onChange = vi.fn();
      const { getByRole } = render(<Textarea onChange={onChange} />);
      const textarea = getByRole('textbox');
      fireEvent.change(textarea, { target: { value: 'test' } });
      expect(onChange).toHaveBeenCalled();
    });

    it('should show error message', () => {
      const { getByText } = render(<Textarea error="Invalid input" />);
      expect(getByText('Invalid input')).toBeDefined();
    });
  });

  describe('Badge', () => {
    it('should render with different variants', () => {
      const { getByText, rerender } = render(<Badge variant="success">Success</Badge>);
      expect(getByText('Success')).toHaveClass('bg-green-100');

      rerender(<Badge variant="error">Error</Badge>);
      expect(getByText('Error')).toHaveClass('bg-red-100');
    });
  });
});