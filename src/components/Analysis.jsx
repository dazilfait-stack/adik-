import { formatCount, formatDuration, LOCK_ATTEMPTS, LOCK_SECONDS, MAX_LENGTH } from '../password-model.js'

export default function Analysis({ model, length, alphabet }) {
  const cards = [
    { id: 'combinations', label: 'Всего комбинаций', value: model && formatCount(model.combinations), note: <span aria-label="N = A в степени L: N — размер набора, A — размер алфавита, L — длина пароля">N = A<sup>L</sup></span> },
    { id: 'unblocked', label: 'Максимум без блокировки', value: model && formatDuration(model.unblockedTime), note: 'При выбранной скорости' },
    { id: 'blocked', label: 'Максимум с блокировкой', value: model && formatDuration(model.blockedTime), note: `${LOCK_ATTEMPTS} попыток и ${LOCK_SECONDS} секунд паузы` },
  ]
  const firstLength = Math.max(1, Math.min(length - 2, MAX_LENGTH - 4))
  const lengths = Array.from({ length: 5 }, (_, index) => firstLength + index)

  return (
    <>
      <section className="metrics" aria-label="Оценка полного перебора">
        {cards.map(({ id, label, value, note }) => (
          <article className={`panel metric metric-${id}`} key={id}>
            <span className="metric-mark" aria-hidden="true" />
            <h2>{label}</h2>
            <strong>{value ?? '—'}</strong>
            <p>{note}</p>
          </article>
        ))}
      </section>
      <section id="analysis" className="panel chart" aria-labelledby="chart-title">
        <div className="chart-heading">
          <h2 id="chart-title">Как влияет длина пароля</h2>
          <p>Число комбинаций по длине. Шкала логарифмическая.</p>
        </div>
        {model ? (
          <ul className="chart-list" aria-label="Комбинации по длине">
            {lengths.map((rowLength) => (
              <li key={rowLength} className={rowLength === length ? 'selected-row' : undefined}>
                <span>{rowLength} симв.<span className="sr-only">{rowLength === length ? ', выбрано' : ''}</span></span>
                <div className="chart-track" aria-hidden="true">
                  <div style={{ width: `${rowLength / lengths.at(-1) * 100}%` }} />
                </div>
                <strong>{formatCount(BigInt(alphabet) ** BigInt(rowLength))}</strong>
              </li>
            ))}
          </ul>
        ) : <p>Укажите допустимую длину, чтобы построить график.</p>}
      </section>
    </>
  )
}
