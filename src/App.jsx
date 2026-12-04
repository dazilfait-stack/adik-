import { useEffect, useState } from 'react'
import SettingsForm from './components/SettingsForm.jsx'
import Monitor from './components/Monitor.jsx'
import Analysis from './components/Analysis.jsx'
import lockImage from './assets/glass-lock.jpg'
import { DEFAULT_SETTINGS, frameAt, makeModel, validateSettings } from './password-model.js'

const defaultFrame = frameAt(makeModel(DEFAULT_SETTINGS), 0)

export default function App() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [run, setRun] = useState(null)
  const [tick, setTick] = useState(0)
  const [error, setError] = useState('')
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')

  const normalized = { ...settings, length: Number(settings.length) }
  const validationError = validateSettings(normalized)
  const model = validationError ? null : makeModel(normalized)
  const frame = run ? frameAt(run, tick) : defaultFrame
  const running = Boolean(run) && frame.phase !== 'complete'

  useEffect(() => {
    if (!running) return undefined

    const timer = window.setInterval(() => setTick((currentTick) => currentTick + 1), 180)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    const updateFullscreen = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', updateFullscreen)
    return () => document.removeEventListener('fullscreenchange', updateFullscreen)
  }, [])

  function changeSetting(name, value) {
    setSettings((current) => ({ ...current, [name]: value }))
    resetRun()
  }

  function resetRun() {
    setRun(null)
    setTick(0)
    setError('')
  }

  function start(event) {
    event.preventDefault()
    if (validationError) {
      setError(validationError)
      return
    }

    setError('')
    setRun(model)
    setTick(0)
  }

  function reset() {
    setSettings(DEFAULT_SETTINGS)
    resetRun()
  }

  async function toggleFullscreen() {
    setFullscreenError('')
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setFullscreenError('Полноэкранный режим недоступен в этом окне.')
    }
  }

  return (
    <>
      <header className="site-header" id="top">
        <div className="shell header-inner">
          <a href="#top" className="brand">
            <span className="brand-mark" aria-hidden="true"><span /></span>
            <span>LOCK<span className="brand-accent"> / LAB</span></span>
          </a>
          <nav className="site-nav" aria-label="Разделы сайта">
            <a href="#experiment">Симулятор</a>
            <a href="#analysis">График</a>
          </nav>
          {document.fullscreenEnabled && (
            <button type="button" className="secondary fullscreen" onClick={toggleFullscreen}>
              {fullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
            </button>
          )}
        </div>
      </header>
      <main className="shell">
        {fullscreenError && <p className="error" role="status">{fullscreenError}</p>}
        <section className="hero" aria-labelledby="title">
          <div className="hero-copy">
            <p className="eyebrow">Лаборатория паролей</p>
            <h1 id="title">Сколько стоит <em>один символ?</em></h1>
            <p>Измените длину пароля и настройте блокировку. Симулятор покажет, как меняется расчётное время поиска.</p>
            <a className="action-link" href="#experiment">К эксперименту</a>
          </div>
          <div className="hero-art">
            <img src={lockImage} alt="" width="1448" height="1086" fetchPriority="high" />
          </div>
        </section>
        <section className="experiment" id="experiment" aria-labelledby="experiment-title">
          <div className="section-heading">
            <h2 id="experiment-title">Симулятор</h2>
            <p>Без ввода настоящего пароля</p>
          </div>
          <div className="layout">
            <SettingsForm settings={settings} error={error} running={running} onChange={changeSetting} onStart={start} onReset={reset} />
            <Monitor
              frame={frame}
              target={model?.target}
              length={model ? normalized.length : 0}
              lockEnabled={settings.lockEnabled}
            />
          </div>
        </section>
        <Analysis model={model} length={normalized.length} alphabet={normalized.alphabet} />
        <section className="panel theory" aria-labelledby="theory-title">
          <h2 id="theory-title">Почему защита работает</h2>
          <div>
            <article><h3>Длина</h3><p>Каждый дополнительный символ умножает число комбинаций на размер набора.</p></article>
            <article><h3>Блокировка</h3><p>Паузы увеличивают время, нужное для большого числа попыток ввода.</p></article>
            <article><h3>На практике</h3><p>Используйте длинные уникальные пароли и включайте многофакторную аутентификацию.</p></article>
          </div>
        </section>
      </main>
      <footer className="shell site-footer"><span>LOCK / LAB</span><span>Расчёты выполняются в браузере</span></footer>
    </>
  )
}
