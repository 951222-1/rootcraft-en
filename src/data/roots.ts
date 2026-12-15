import { ROOTS_PART_1 } from './rootsPart1'
import { ROOTS_PART_2 } from './rootsPart2'
import { UNITS } from './units'

export { UNITS }

export const ROOTS = [...ROOTS_PART_1, ...ROOTS_PART_2]

export const ALL_WORDS = ROOTS.flatMap((root) =>
  root.words.map((word) => ({
    ...word,
    rootId: root.id,
    rootLabel: root.root,
    rootMeaningZh: root.meaningZh,
    unitId: root.unitId,
  }))
)
