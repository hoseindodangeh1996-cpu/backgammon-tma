import { useHaptic } from '@/hooks/useHaptic';
import { useAppStore } from '@/store/appStore';
import type { AppLocale } from '@/locales';
import { cn } from '@/lib/cn';

// Language names are always written in their own language.
const LANGUAGES: { code: AppLocale; label: string }[] = [
  { code: 'hy', label: 'Հայերեն' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

/** Small language switch (used at the top of the main menu). */
export function LanguageSwitch({ className }: { className?: string }) {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const { impact } = useHaptic();

  return (
    <div
      role="group"
      aria-label="Language"
      className={cn(
        'flex rounded-full border border-gold/30 bg-night/60 p-0.5 backdrop-blur',
        className,
      )}
    >
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => {
            impact('light');
            setLanguage(l.code);
          }}
          className={cn(
            'rounded-full px-2.5 py-1 text-xs font-semibold transition',
            language === l.code ? 'bg-gold text-night' : 'text-cream/70',
          )}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
