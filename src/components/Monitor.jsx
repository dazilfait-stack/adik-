import { formatCount, formatDuration, LOCK_ATTEMPTS } from '../password-model.js'

const STATES = {
  idle: 'Ожидание',
  running: 'Модель запущена',
  locked: `Пауза после ${LOCK_ATTEMPTS} ошибок`,
  complete: 'Цель достигнута',
}

export default function Monitor({ frame, target, length, lockEnabled }) {
  const { phase, attempts, blocks, elapsed, progress } = frame
  const percentage = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(progress)

  return (
    <section className={`panel monitor monitor-${phase}`} aria-labelledby="monitor-title">
      <div className="monitor-heading">
        <h2 id="monitor-title">Ход эксперимента</h2>
        <span className={`status status-${phase}`} role="status">
          <span className="status-dot" aria-hidden="true" />
          {STATES[phase]}
        </span>
      </div>
      <div className="monitor-display">
        <div className="telemetry-grid" aria-hidden="true" />
        <small>Модельное время</small>
        <strong className="clock">{formatDuration(elapsed)}</strong>
        <div className="slots" aria-hidden="true">
          {Array.from({ length }, (_, index) => (
            <span key={index} className={index < Math.floor(progress / 100 * length) ? 'filled' : ''} />
          ))}
        </div>
      </div>
      <div className="progress-heading"><span>До условной цели</span><strong>{percentage}%</strong></div>
      <progress aria-label="Прогресс эксперимента" max="100" value={progress} />
      <dl className="stats">
        <div><dt>Попытки</dt><dd>{formatCount(attempts)}</dd></div>
        <div><dt>Блокировки</dt><dd>{formatCount(blocks)}</dd></div>
        <div><dt>Условная цель</dt><dd>{target === undefined ? '—' : formatCount(target)}</dd></div>
      </dl>
      <p className="monitor-note">
        Цель находится посередине пространства поиска.{' '}
        {lockEnabled
          ? 'После первой паузы модель группирует попытки и паузы.'
          : 'Модель группирует попытки и показывает результат за несколько секунд.'}
      </p>
    </section>
  )
}
