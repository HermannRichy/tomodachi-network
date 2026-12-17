'use client';
import { cx } from './ui';

/** Onglets texte soulignés d'un trait violet. */
export function Tabs<T extends string>({ items, value, onChange, className, accent = 'primary' }: { items: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; className?: string; accent?: 'primary' | 'magic' }) {
  return (
    <div role="tablist" className={cx('no-scrollbar flex items-end gap-[22px] overflow-x-auto', className)}>
      {items.map((t) => {
        const on = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={cx('relative min-h-11 pb-2 text-[15px] whitespace-nowrap transition-colors', on ? 'font-bold text-ink' : 'font-semibold text-ink-muted hover:text-ink')}
          >
            {t.label}
            {t.count != null && <span className={cx('ml-1.5 rounded-pill px-1.5 text-[11.5px] font-bold', accent === 'magic' ? 'bg-magic-soft text-magic-strong' : 'bg-primary-soft text-primary-strong')}>{t.count}</span>}
            {on && <span className={cx('absolute bottom-0 left-1/2 h-[3px] w-[18px] -translate-x-1/2 rounded-sm', accent === 'magic' ? 'bg-magic' : 'bg-primary')} />}
          </button>
        );
      })}
    </div>
  );
}

/** Interrupteur accessible. */
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-[30px] w-[50px] flex-none rounded-full transition-colors', checked ? 'bg-primary' : 'bg-lilac')}
    >
      <span className={cx('absolute top-[3px] left-0 size-6 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[23px]' : 'translate-x-[3px]')} />
    </button>
  );
}
