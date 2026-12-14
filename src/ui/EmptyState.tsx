import type { ComponentChildren } from 'preact';
import { Leaf } from './art';
import './ui.css';

export interface EmptyStateProps {
  title: string;
  body?: string;
  action?: ComponentChildren;
  class?: string;
}

/** A quiet empty page: one unfilled leaf, a line, and at most one action. */
export function EmptyState({ title, body, action, class: cls }: EmptyStateProps) {
  return (
    <div class={`empty${cls ? ` ${cls}` : ''}`}>
      <Leaf state="future" size={44} day={9} />
      <h2 class="empty__title">{title}</h2>
      {body && <p class="empty__body">{body}</p>}
      {action && <div class="empty__action">{action}</div>}
    </div>
  );
}
