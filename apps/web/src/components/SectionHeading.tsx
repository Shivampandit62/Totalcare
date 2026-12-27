type Props = {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  action?: React.ReactNode;
};

export function SectionHeading({ eyebrow, title, description, align = 'left', action }: Props) {
  const centered = align === 'center';
  return (
    <div
      className={`flex flex-wrap gap-4 ${centered ? 'flex-col items-center text-center' : 'items-end justify-between'}`}
    >
      <div className={centered ? 'max-w-2xl' : 'max-w-2xl'}>
        {eyebrow ? (
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
        ) : null}
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
