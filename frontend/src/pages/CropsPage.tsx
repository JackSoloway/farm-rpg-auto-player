import { useEffect, useRef, useState } from 'react'
import { loadCrops, loadIcon, type Crop, type Seed } from '../api/crops.ts'
import { clearSession } from '../session.ts'
import Sprout from './Sprout.tsx'
import './CropsPage.css'

type Props = { token: string; onBack: () => void }
type Status = 'loading' | 'error' | 'expired' | 'ready'

const plural = new Intl.PluralRules('ru')
function count(value: number, one: string, few: string, many: string) {
  const form = plural.select(value)
  return `${value} ${form === 'one' ? one : form === 'few' ? few : many}`
}

function seedCount(value: number) {
  return count(value, 'вид семян', 'вида семян', 'видов семян')
}

function ItemIcon({ path, token }: { path: string; token: string }) {
  const [url, setUrl] = useState<string>()

  useEffect(() => {
    const controller = new AbortController()
    let objectUrl: string | undefined
    setUrl(undefined)
    loadIcon(path, token, controller.signal).then(blob => {
      if (controller.signal.aborted) return
      objectUrl = URL.createObjectURL(blob)
      setUrl(objectUrl)
    }).catch(() => {
      if (!controller.signal.aborted) setUrl(undefined)
    })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [path, token])

  return <span className="item-icon" aria-hidden="true">
    {url ? <img src={url} alt="" onError={() => setUrl(undefined)} /> : <Sprout />}
  </span>
}

function SeedCard({ seed, token }: { seed: Seed; token: string }) {
  return <article className="seed-card">
    <div className="seed-summary">
      <ItemIcon path={seed.imageUrl} token={token} />
      <div>
        <h3>{seed.name}</h3>
        <span className={seed.purchasableSeed ? 'seed-sale available' : 'seed-sale'}>
          {seed.purchasableSeed && <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12v9h16v-9M3 10l2-7h14l2 7a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM9 10l1-7m5 7-1-7M10 21v-5h4v5"/>
          </svg>}
          {seed.purchasableSeed ? 'В продаже' : 'Не продаются'}
        </span>
      </div>
      <div className="seed-yield"><strong>×{seed.cropMultiplier}</strong>Множитель</div>
    </div>
    <div className="seed-drops">
      <span>Дополнительные выпадения</span>
      {seed.extraDrops.length === 0 ? '—' : seed.extraDrops.map(drop =>
        <span key={drop.itemId} className="seed-drop" aria-label={drop.name} role="img" tabIndex={0}>
          <ItemIcon path={drop.imageUrl} token={token} />
          <span>{drop.name}</span>
        </span>
      )}
    </div>
  </article>
}

function Catalog({ crops, token }: { crops: Crop[]; token: string }) {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<number>()
  const list = useRef<HTMLDivElement>(null)
  function search(value: string) {
    setQuery(value)
    setSelectedId(undefined)
    if (list.current) list.current.scrollTop = 0
  }
  const filter = query.trim().toLowerCase()
  const results = crops.filter(crop => crop.name.toLowerCase().includes(filter))
  const selected = results.find(crop => crop.cropItemId === selectedId) ?? results[0]

  return <div className="catalog-layout">
    <aside className="crop-picker" aria-label="Список культур">
      <label className="crop-search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input type="search" placeholder="Поиск культур" aria-label="Поиск культур" value={query}
          onChange={event => search(event.target.value)} />
      </label>
      <div className="crop-list" ref={list}>
        {results.map(crop =>
          <button key={crop.cropItemId} type="button" aria-pressed={crop === selected}
            onClick={() => setSelectedId(crop.cropItemId)}>
            <ItemIcon path={crop.imageUrl} token={token} />
            {crop.name}
            {crop === selected && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>}
          </button>
        )}
      </div>
    </aside>
    {selected ? <section className="crop-detail" aria-labelledby="crop-name">
      <div className="crop-intro" aria-live="polite">
        <div>
          <h2 id="crop-name">{selected.name}</h2>
          <p>{seedCount(selected.seeds.length)}</p>
        </div>
        <ItemIcon key={selected.cropItemId} path={selected.imageUrl} token={token} />
      </div>
      {selected.seeds.map(seed => <SeedCard key={seed.seedItemId} seed={seed} token={token} />)}
    </section> : <div className="catalog-notice" role="status">
      <p>Культуры не найдены.</p>
      <button onClick={() => search('')}>Сбросить поиск</button>
    </div>}
  </div>
}

export default function CropsPage({ token, onBack }: Props) {
  const [status, setStatus] = useState<Status>('loading')
  const [crops, setCrops] = useState<Crop[]>([])
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    document.title = 'Farm RPG — Культуры'
    const controller = new AbortController()
    loadCrops(token, controller.signal).then(data => {
      if (controller.signal.aborted) return
      if (!data) {
        clearSession()
        setStatus('expired')
        return
      }
      setCrops(data.filter(crop => crop.seeds.length > 0))
      setStatus('ready')
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error')
    })
    return () => controller.abort()
  }, [token, attempt])

  function retry() {
    setStatus('loading')
    setAttempt(attempt + 1)
  }

  const variants = crops.reduce((total, crop) => total + crop.seeds.length, 0)
  return <main className="crops-page">
    <header className="farm-bar">
      <span><Sprout /> Farm RPG</span>
      <button onClick={onBack}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M3 21a9 8 0 0 1 18 0Z"/></svg>
        {status === 'expired' ? 'Войти' : 'Мой профиль'}
      </button>
    </header>
    <section className="catalog-panel">
      <div className="catalog-title">
        <h1>Культуры</h1>
        {status === 'ready' && <span>{count(crops.length, 'культура', 'культуры', 'культур')} · {seedCount(variants)}</span>}
      </div>
      {status === 'ready' && crops.length > 0 ? <Catalog crops={crops} token={token} /> :
        <div className="catalog-notice" role="status">
          {status === 'loading' && <p>Загружаем культуры…</p>}
          {status === 'expired' && <><p>Сессия истекла. Войдите в приложение снова.</p><button onClick={onBack}>Войти</button></>}
          {status === 'error' && <><p>Не удалось загрузить культуры.</p><button onClick={retry}>Повторить</button></>}
          {status === 'ready' && <><p>В справочнике пока нет культур с семенами.</p><button onClick={retry}>Обновить</button></>}
        </div>}
    </section>
  </main>
}
