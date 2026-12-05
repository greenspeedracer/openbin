import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ColorSquarePicker } from '../ColorPicker';

describe('ColorSquarePicker', () => {
  it('shows the resolved hex of an existing hue:shade key', () => {
    render(<ColorSquarePicker value="220:2" onChange={() => {}} />);
    const hex = screen.getByDisplayValue(/^#[0-9A-F]{6}$/) as HTMLInputElement;
    expect(hex.value).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('emits uppercase hex when a valid hex is typed', () => {
    const onChange = vi.fn();
    render(<ColorSquarePicker value="" onChange={onChange} />);
    const hex = screen.getAllByRole('textbox')[0];
    fireEvent.change(hex, { target: { value: 'a1b2c3' } });
    expect(onChange).toHaveBeenCalledWith('#A1B2C3');
  });

  it('emits hex from RGB channels', () => {
    const onChange = vi.fn();
    render(<ColorSquarePicker value="#000000" onChange={onChange} />);
    const [red] = screen.getAllByRole('spinbutton');
    fireEvent.change(red, { target: { value: '255' } });
    expect(onChange).toHaveBeenLastCalledWith('#FF0000');
  });

  it('quick buttons emit black, white and none', () => {
    const onChange = vi.fn();
    render(<ColorSquarePicker value="#123456" onChange={onChange} />);
    fireEvent.click(screen.getByTitle('Black'));
    fireEvent.click(screen.getByTitle('White'));
    fireEvent.click(screen.getByTitle('None'));
    expect(onChange.mock.calls.map((c) => c[0])).toEqual(['black', 'white', '']);
  });
});
