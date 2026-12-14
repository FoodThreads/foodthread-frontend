// Demo persistence only: this module never calls the API or Fabric.
export const DEMO_PRODUCER = 'Productor de demostración'
const STORAGE_KEY = 'foodthread.demo.lots.v1'

export type Lot = {
  id: string
  product: string
  quantity: number
  unit: 'kg'
  custodian: string
  createdAt: string
}
export type LotInput = Pick<Lot, 'id' | 'product' | 'quantity' | 'unit'>
export type LotErrors = Partial<Record<keyof LotInput, string>>

export class LotValidationError extends Error {
  constructor(public errors: LotErrors) {
    super('Revisa los campos indicados.')
  }
}

const demoLots: Lot[] = [
  { id: 'LOT-DEMO-001', product: 'Tomates', quantity: 240, unit: 'kg', custodian: DEMO_PRODUCER, createdAt: '2026-12-01T10:00:00Z' },
  { id: 'LOT-DEMO-002', product: 'Naranjas', quantity: 125.5, unit: 'kg', custodian: DEMO_PRODUCER, createdAt: '2026-12-02T10:00:00Z' },
]

function isLot(value: unknown): value is Lot {
  if (typeof value !== 'object' || value === null) return false
  const lot = value as Record<string, unknown>
  return typeof lot.id === 'string' && lot.id.trim().length > 0
    && typeof lot.product === 'string' && lot.product.trim().length > 0
    && typeof lot.quantity === 'number' && Number.isFinite(lot.quantity) && lot.quantity > 0
    && lot.unit === 'kg' && typeof lot.custodian === 'string' && lot.custodian.trim().length > 0
    && typeof lot.createdAt === 'string' && Number.isFinite(Date.parse(lot.createdAt))
}

// IDs are compared without outer whitespace or case differences.
function normalizedId(id: string) { return id.trim().toLowerCase() }

export function listLots(): Lot[] {
  let raw: string | null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    throw new Error('No se puede acceder al almacenamiento de este navegador. Habilítalo para consultar y guardar los lotes de demostración.')
  }
  if (raw === null) return demoLots.map(lot => ({ ...lot }))
  try {
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data) || !data.every(isLot)
      || new Set(data.map(lot => normalizedId(lot.id))).size !== data.length) {
      throw new Error('Invalid stored lots')
    }
    return data
  } catch {
    throw new Error('Los datos de demostración guardados no se pueden leer. No se han sobrescrito. Revisa el almacenamiento local de FoodThread en este navegador.')
  }
}

export function readLot(id: string): Lot | undefined {
  return listLots().find(lot => normalizedId(lot.id) === normalizedId(id))
}

export function createLot(input: LotInput): Lot {
  const errors: LotErrors = {}
  if (!input.id.trim()) errors.id = 'Introduce un ID para el lote.'
  if (!input.product.trim()) errors.product = 'Introduce el producto.'
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) errors.quantity = 'Introduce una cantidad mayor que cero.'
  if (input.unit !== 'kg') errors.unit = 'La única unidad disponible es kg.'
  if (Object.keys(errors).length) throw new LotValidationError(errors)

  const lots = listLots()
  if (lots.some(lot => normalizedId(lot.id) === normalizedId(input.id))) {
    throw new LotValidationError({ id: 'Ya existe un lote con este ID. Introduce uno diferente.' })
  }
  const lot: Lot = {
    id: input.id.trim(), product: input.product.trim(), quantity: input.quantity, unit: 'kg',
    custodian: DEMO_PRODUCER, createdAt: new Date().toISOString(),
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...lots, lot]))
  } catch {
    throw new Error('No se pudo guardar el lote en este navegador. Comprueba el espacio disponible y los permisos de almacenamiento y vuelve a intentarlo.')
  }
  return lot
}
