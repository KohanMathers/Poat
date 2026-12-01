import { forwardRef, type ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  size?: 'sm' | 'md';
  tipBelow?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, active, size = 'md', tipBelow = true, className = '', children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      aria-pressed={active}
      data-tip={label}
      data-tip-pos={tipBelow ? 'below' : 'above'}
      className={`icon-btn icon-btn--${size}${active ? ' is-active' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
});
