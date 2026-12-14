import type { ComponentChildren, ButtonHTMLAttributes } from 'preact';
import { Icon } from './icons';
import './ui.css';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'size'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'md' | 'lg';
  block?: boolean;
  icon?: string;
  href?: string;
  children?: ComponentChildren;
}

export function Button({ variant = 'primary', size = 'md', block, icon, href, children, class: cls, type = 'button', ...rest }: ButtonProps) {
  const className = ['btn', 'pressable', `btn--${variant}`, `btn--${size}`, block ? 'btn--block' : '', cls ?? ''].filter(Boolean).join(' ');
  const inner = (
    <>
      {icon && <Icon name={icon} size={20} />}
      <span>{children}</span>
    </>
  );
  if (href) {
    return (
      <a class={className} href={href}>
        {inner}
      </a>
    );
  }
  return (
    <button {...rest} type={type as 'button'} class={className}>
      {inner}
    </button>
  );
}
