import { Button } from 'src/ui/Button';
import '../Today/letter.css';

/** Paper-styled letter text with a single action; styles live in screens/Today/today.css (.letter__*). */
export function LetterBody({ from, lead, title, body, cta, onClose }: { from: string; lead: string; title: string; body: string; cta: string; onClose: () => void }) {
  return (
    <article class="letter__paper">
      <p class="letter__from">{lead} {from}</p>
      <h2 class="letter__title">{title}</h2>
      {body.split(/\n{2,}/).map((p, i) => (
        <p class="letter__p" key={i}>{p}</p>
      ))}
      <div class="letter__close">
        <Button block size="lg" onClick={onClose} data-autofocus>{cta}</Button>
      </div>
    </article>
  );
}
