import { ALPHABETS, LOCK_ATTEMPTS, LOCK_SECONDS, MAX_LENGTH, RATES } from '../password-model.js'

export default function SettingsForm({ settings, error, running, onChange, onStart, onReset }) {
  const rangeLength = Math.max(1, Math.min(MAX_LENGTH, Number(settings.length) || 1))

  return (
    <section className="panel settings" aria-labelledby="settings-title">
      <h2 id="settings-title">Параметры</h2>
      <form onSubmit={onStart} noValidate>
        <fieldset disabled={running}>
          <div className="field length-field">
            <label htmlFor="length">Длина пароля</label>
            <input
              id="length"
              type="number"
              inputMode="numeric"
              min="1"
              max={MAX_LENGTH}
              value={settings.length}
              onChange={(event) => onChange('length', event.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'settings-error' : undefined}
            />
            <input
              type="range"
              aria-label="Изменить длину пароля"
              min="1"
              max={MAX_LENGTH}
              value={rangeLength}
              onChange={(event) => onChange('length', event.target.value)}
            />
            <div className="range-endpoints" aria-hidden="true"><span>1</span><span>{MAX_LENGTH}</span></div>
          </div>
          <div className="field">
            <label htmlFor="alphabet">Набор символов</label>
            <select id="alphabet" value={settings.alphabet} onChange={(event) => onChange('alphabet', Number(event.target.value))}>
              {ALPHABETS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="rate">Условных попыток в секунду</label>
            <select id="rate" value={settings.rate} onChange={(event) => onChange('rate', Number(event.target.value))}>
              {RATES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <label className="switch">
            <input type="checkbox" checked={settings.lockEnabled} onChange={(event) => onChange('lockEnabled', event.target.checked)} />
            <span><strong>Временная блокировка</strong><small>{LOCK_SECONDS} секунд после {LOCK_ATTEMPTS} ошибок</small></span>
          </label>
        </fieldset>
        {error && <p id="settings-error" className="error" role="alert">{error}</p>}
        <div className="buttons">
          <button type="submit" disabled={running}>Запустить модель</button>
          <button type="button" className="secondary" onClick={onReset}>Сбросить</button>
        </div>
      </form>
    </section>
  )
}
