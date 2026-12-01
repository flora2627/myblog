// Registry of the interactive figures used by <Figure id="…" /> in the MDX body.
import { meta as m1, create as c1 } from './fig01'
import { meta as m2, create as c2 } from './fig02'
import { meta as m3, create as c3 } from './fig03'
import { meta as m4, create as c4 } from './fig04'
import { meta as m5, create as c5 } from './fig05'
import { meta as m6, create as c6 } from './fig06'
import { meta as m7, create as c7 } from './fig07'
import { meta as m8, create as c8 } from './fig08'
import { meta as m9, create as c9 } from './fig09'

export const FIGURES = {
  fig01: { ...m1, create: c1 },
  fig02: { ...m2, create: c2 },
  fig03: { ...m3, create: c3 },
  fig04: { ...m4, create: c4 },
  fig05: { ...m5, create: c5 },
  fig06: { ...m6, create: c6 },
  fig07: { ...m7, create: c7 },
  fig08: { ...m8, create: c8 },
  fig09: { ...m9, create: c9 },
}
