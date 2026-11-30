const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

interface DieProps {
  value: number;
  used?: boolean; // greyed out once spent
  small?: boolean; // compact size for the robot's last-turn panel
}

export function Die({ value, used = false, small = false }: DieProps) {
  const box = small ? 'w-7 rounded-md p-1' : 'w-12 rounded-xl p-1.5';
  const pip = small ? 'h-1.5 w-1.5' : 'h-2.5 w-2.5';
  return (
    <div
      role="img"
      aria-label={String(value)}
      className={`grid aspect-square grid-cols-3 grid-rows-3 bg-stone-50 shadow-lg ${box} ${
        used ? 'opacity-30' : ''
      }`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="flex items-center justify-center">
          {PIPS[value]?.includes(i) && <span className={`${pip} rounded-full bg-stone-900`} />}
        </div>
      ))}
    </div>
  );
}
