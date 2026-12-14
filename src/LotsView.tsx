import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { createLot, DEMO_PRODUCER, listLots, LotValidationError, readLot } from './lots'
import type { Lot, LotErrors } from './lots'

const quantityFormat = new Intl.NumberFormat('es-ES', { maximumSignificantDigits: 15 })
const dateFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeStyle: 'short' })
const lotUrl = (id: string) => `#/lotes/detalle/${encodeURIComponent(id)}`
const messageFor = (error: unknown) => error instanceof Error ? error.message : 'No se pudieron leer los lotes de demostración.'

function DemoNotice() {
  return <aside className="demo-notice" aria-label="Origen de los datos"><strong>Datos de demostración</strong><p>Estos lotes se guardan solo en este navegador. No se envían a la API ni se registran en Fabric. El estado de la conexión se comprueba por separado.</p></aside>
}

function LotList() {
  const [result] = useState(() => {
    try { return { lots: listLots(), error: '' } }
    catch (error) { return { lots: [], error: messageFor(error) } }
  })
  return <>
    <div className="view-heading"><div><p className="eyebrow">TRAZABILIDAD ALIMENTARIA</p><h1>Lotes</h1></div><a className="button-link" href="#/lotes/nuevo">Registrar lote</a></div>
    <DemoNotice />
    {result.error ? <p className="error-message" role="alert">{result.error}</p> : result.lots.length === 0 ?
      <section className="panel empty-state"><h2>Aún no hay lotes</h2><p>Registra tu primer lote de demostración para verlo aquí.</p><a href="#/lotes/nuevo">Registrar el primer lote</a></section> :
      <><p className="list-count">{result.lots.length} {result.lots.length === 1 ? 'lote disponible' : 'lotes disponibles'}</p><ul className="lot-list">{result.lots.map(lot =>
        <li key={lot.id} className="panel lot-card"><h2><a href={lotUrl(lot.id)}>{lot.id}</a></h2><p className="lot-product">{lot.product}</p><dl className="lot-summary"><div><dt>Cantidad</dt><dd>{quantityFormat.format(lot.quantity)} {lot.unit}</dd></div><div><dt>Custodio inicial</dt><dd>{lot.custodian}</dd></div></dl></li>
      )}</ul></>}
  </>
}

function LotForm() {
  const form = useRef<HTMLFormElement>(null)
  const [errors, setErrors] = useState<LotErrors>({})
  const [saveError, setSaveError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setSaveError('')
    const data = new FormData(event.currentTarget)
    try {
      const lot = createLot({
        id: String(data.get('id') || ''), product: String(data.get('product') || ''),
        quantity: Number(data.get('quantity')), unit: 'kg',
      })
      window.location.hash = lotUrl(lot.id)
    } catch (error) {
      if (error instanceof LotValidationError) {
        setErrors(error.errors)
        // Wait for React to attach the error text before focusing the first invalid field.
        requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus())
      } else setSaveError(messageFor(error))
    }
  }
  return <>
    <a className="back-link" href="#/lotes">← Volver a los lotes</a>
    <div className="view-heading"><div><p className="eyebrow">NUEVO LOTE</p><h1>Registrar lote</h1></div></div>
    <DemoNotice />
    <form className="panel lot-form" ref={form} onSubmit={submit} noValidate>
      <p>Todos los campos son obligatorios. El custodio inicial será <strong>{DEMO_PRODUCER}</strong>.</p>
      <div className="field"><label htmlFor="lot-id">ID del lote</label><input id="lot-id" name="id" type="text" required aria-invalid={Boolean(errors.id)} aria-describedby={`id-help${errors.id ? ' id-error' : ''}`} /><p id="id-help" className="field-help">Debe ser único; no se distinguen mayúsculas de minúsculas.</p>{errors.id && <p className="field-error" id="id-error">{errors.id}</p>}</div>
      <div className="field"><label htmlFor="lot-product">Producto</label><input id="lot-product" name="product" type="text" required aria-invalid={Boolean(errors.product)} aria-describedby={errors.product ? 'product-error' : undefined} />{errors.product && <p className="field-error" id="product-error">{errors.product}</p>}</div>
      <div className="form-row"><div className="field"><label htmlFor="lot-quantity">Cantidad</label><input id="lot-quantity" name="quantity" type="number" step="any" min="0" inputMode="decimal" required aria-invalid={Boolean(errors.quantity)} aria-describedby={`quantity-help${errors.quantity ? ' quantity-error' : ''}`} /><p className="field-help" id="quantity-help">Introduce una cantidad mayor que cero.</p>{errors.quantity && <p className="field-error" id="quantity-error">{errors.quantity}</p>}</div><div className="field"><label htmlFor="lot-unit">Unidad</label><select id="lot-unit" name="unit"><option value="kg">Kilogramos (kg)</option></select></div></div>
      <p className="field-help">Los datos seguirán disponibles al recargar en este navegador, mientras no borres su almacenamiento.</p>
      {saveError && <p role="alert" className="error-message">{saveError}</p>}
      {Object.keys(errors).length > 0 && <p role="alert" className="field-error">Revisa los campos indicados antes de guardar.</p>}
      <div className="form-actions"><button type="submit">Guardar lote de demostración</button><a href="#/lotes">Cancelar</a></div>
    </form>
  </>
}

function LotDetail({ id }: { id: string }) {
  const [result] = useState(() => {
    try { return { lot: readLot(id), error: '' } }
    catch (error) { return { lot: undefined, error: messageFor(error) } }
  })
  const lot: Lot | undefined = result.lot
  return <>
    <a className="back-link" href="#/lotes">← Volver a los lotes</a>
    <div className="view-heading"><div><p className="eyebrow">DETALLE DEL LOTE</p><h1>{lot ? lot.id : 'Lote no disponible'}</h1></div></div>
    <DemoNotice />
    {result.error ? <p className="error-message" role="alert">{result.error}</p> : lot ?
      <section className="panel" aria-label="Información del lote"><h2>{lot.product}</h2><dl className="lot-details"><div><dt>ID del lote</dt><dd>{lot.id}</dd></div><div><dt>Producto</dt><dd>{lot.product}</dd></div><div><dt>Cantidad</dt><dd>{quantityFormat.format(lot.quantity)} {lot.unit}</dd></div><div><dt>Custodio inicial</dt><dd>{lot.custodian}</dd></div><div><dt>Fecha de registro (este navegador)</dt><dd><time dateTime={lot.createdAt}>{dateFormat.format(new Date(lot.createdAt))}</time></dd></div></dl></section> :
      <section className="panel"><h2>No se ha encontrado este lote</h2><p>Puede que no exista en este navegador o que se hayan borrado los datos de demostración.</p><a href="#/lotes">Ver los lotes disponibles</a></section>}
  </>
}

export function LotsView({ route }: { route: string }) {
  if (route === '#/lotes') return <LotList />
  if (route === '#/lotes/nuevo') return <LotForm />
  const match = route.match(/^#\/lotes\/detalle\/(.+)$/)
  if (match) {
    try { return <LotDetail id={decodeURIComponent(match[1])} /> }
    catch { /* Invalid URL encoding falls through to the missing-page message. */ }
  }
  return <><div className="view-heading"><h1>Página no encontrada</h1></div><DemoNotice /><a href="#/lotes">Volver a los lotes</a></>
}
