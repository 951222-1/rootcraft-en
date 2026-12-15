import { MorphemePart, MorphemeType } from '../types'

export const MORPHEME_STYLES: Record<
  MorphemeType,
  {
    label: string
    pill: string
    badge: string
    dot: string
    ring: string
  }
> = {
  prefix: {
    label: '字首',
    pill: 'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]',
    badge: 'bg-[#E0E7FF] text-[#3730A3]',
    dot: 'bg-[#4F46E5]',
    ring: 'ring-[#818CF8]',
  },
  root: {
    label: '字根',
    pill: 'bg-[#FFF7ED] text-[#9A3412] border-[#FDBA74]',
    badge: 'bg-[#FFEDD5] text-[#9A3412]',
    dot: 'bg-[#EA580C]',
    ring: 'ring-[#FB923C]',
  },
  suffix: {
    label: '字尾',
    pill: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
    badge: 'bg-[#D1FAE5] text-[#065F46]',
    dot: 'bg-[#059669]',
    ring: 'ring-[#34D399]',
  },
}

export function MorphemeLegend() {
  return (
    <div className="inline-flex flex-wrap items-center gap-3 text-xs font-medium text-[#57534E]">
      <span className="text-[#78716C]">積木色碼：</span>
      {(['prefix', 'root', 'suffix'] as MorphemeType[]).map((type) => {
        const s = MORPHEME_STYLES[type]
        return (
          <span
            key={type}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${s.pill}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
            {s.label}
          </span>
        )
      })}
    </div>
  )
}

interface MorphemeAnatomyProps {
  morphemes: MorphemePart[]
  size?: 'sm' | 'md'
}

export function MorphemeAnatomy({ morphemes, size = 'md' }: MorphemeAnatomyProps) {
  return (
    <div className="flex flex-wrap items-stretch gap-2">
      {morphemes.map((part, idx) => {
        const style = MORPHEME_STYLES[part.type]
        return (
          <div key={`${part.text}-${idx}`} className="flex items-center gap-2">
            <div
              className={`flex flex-col items-center justify-center rounded-xl border transition-transform hover:-translate-y-0.5 ${
                style.pill
              } ${size === 'sm' ? 'px-2.5 py-1.5 min-w-[60px]' : 'px-3.5 py-2 min-w-[78px]'}`}
            >
              <span className="text-[10px] font-semibold tracking-wide opacity-75">
                {style.label}
              </span>
              <span
                className={`font-mono-code font-bold tracking-tight ${
                  size === 'sm' ? 'text-sm' : 'text-base'
                }`}
              >
                {part.type === 'prefix'
                  ? `${part.text}-`
                  : part.type === 'suffix'
                    ? `-${part.text}`
                    : part.text}
              </span>
              <span
                className={`mt-0.5 text-center leading-tight opacity-90 ${
                  size === 'sm' ? 'text-[11px]' : 'text-xs'
                }`}
              >
                {part.meaningZh}
              </span>
            </div>
            {idx < morphemes.length - 1 && (
              <span className="text-sm font-bold text-[#A8A29E] select-none">+</span>
            )}
          </div>
        )
      })}
    </div>
  )
}
