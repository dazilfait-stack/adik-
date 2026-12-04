/**
 * Pure data model for the password-space counter demo.
 *
 * This module deliberately models counters only.  It does not generate,
 * test, or enumerate passwords.
 */

export const DEFAULT_SETTINGS = {
  length: 6,
  alphabet: 10,
  rate: 1000,
  lockEnabled: true,
}

export const ALPHABETS = [
  { value: 10, label: '10 символов: цифры' },
  { value: 26, label: '26 символов: строчные буквы' },
  { value: 62, label: '62 символа: буквы и цифры' },
  { value: 94, label: '94 символа: расширенный набор' },
]

export const RATES = [
  { value: 10, label: '10 попыток в секунду' },
  { value: 1000, label: '1 000 попыток в секунду' },
  { value: 1_000_000, label: '1 000 000 попыток в секунду' },
]

export const MAX_LENGTH = 16
export const LOCK_ATTEMPTS = 5
export const LOCK_SECONDS = 30

const MICROSECONDS_PER_SECOND = 1_000_000n
const LOCK_MICROSECONDS = BigInt(LOCK_SECONDS) * MICROSECONDS_PER_SECOND
const FRAME_COUNT = 32
const FIRST_GROUP_FRAME = 1
const LOCK_PHASE_LAST_FRAME = 6

const alphabetValues = new Set(ALPHABETS.map(({ value }) => value))
const rateValues = new Set(RATES.map(({ value }) => value))

/**
 * Return an empty string for valid settings, or a short Russian error for the
 * first invalid setting.
 */
export function validateSettings(settings) {
  if (settings === null || typeof settings !== 'object') {
    return 'Настройки должны быть объектом.'
  }

  if (!Number.isInteger(settings.length) || settings.length < 1 || settings.length > MAX_LENGTH) {
    return `Длина должна быть целым числом от 1 до ${MAX_LENGTH}.`
  }

  if (!Number.isInteger(settings.alphabet) || !alphabetValues.has(settings.alphabet)) {
    return 'Алфавит должен содержать 10, 26, 62 или 94 символа.'
  }

  if (!Number.isInteger(settings.rate) || !rateValues.has(settings.rate)) {
    return 'Скорость должна быть 10, 1000 или 1000000 попыток в секунду.'
  }

  if (typeof settings.lockEnabled !== 'boolean') {
    return 'Параметр блокировки должен быть логическим.'
  }

  return ''
}

function ceilDivide(value, divisor) {
  return (value + divisor - 1n) / divisor
}

function processingTime(attempts, rate) {
  // All supported rates divide 1 000 000 exactly.  Keeping this as integer
  // arithmetic makes the final frame deterministic and avoids Infinity.
  return (attempts * MICROSECONDS_PER_SECOND) / BigInt(rate)
}

function maxBlocksForTarget(target) {
  return (target - 1n) / BigInt(LOCK_ATTEMPTS)
}

function blocksForAttempts(attempts, target) {
  if (attempts <= 0n || target <= 0n) return 0n

  const maximum = maxBlocksForTarget(target)
  const completedGroups = attempts / BigInt(LOCK_ATTEMPTS)
  return completedGroups < maximum ? completedGroups : maximum
}

/**
 * Build the immutable-sized values used by the visualisation.
 *
 * `unblockedTime` and `blockedTime` are integer microseconds for a complete
 * pass over `combinations`; frameAt separately models the midpoint `target`.
 */
export function makeModel(settings = DEFAULT_SETTINGS) {
  const validationError = validateSettings(settings)
  if (validationError) {
    throw new RangeError(validationError)
  }

  const combinations = BigInt(settings.alphabet) ** BigInt(settings.length)
  const target = ceilDivide(combinations, 2n)
  // The summary cards describe a complete pass over the whole space.  Frames
  // below intentionally use `target` instead, since the demo stops at the
  // midpoint and applies the final-frame formula to that midpoint.
  const unblockedTime = processingTime(combinations, settings.rate)
  const blockedTime = unblockedTime
    + ((combinations - 1n) / BigInt(LOCK_ATTEMPTS)) * LOCK_MICROSECONDS

  return {
    combinations,
    target,
    unblockedTime,
    blockedTime,
    rate: settings.rate,
    lockEnabled: settings.lockEnabled,
  }
}

function normalizeTick(tick) {
  if (typeof tick === 'bigint') {
    if (tick <= 0n) return 0
    return tick > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(tick)
  }

  if (typeof tick !== 'number') return 0
  const numericTick = tick
  if (!Number.isFinite(numericTick) || numericTick <= 0) return 0
  return Math.min(Number.MAX_SAFE_INTEGER, Math.floor(numericTick))
}

function runningAttempts(target, tick) {
  if (tick <= 0 || target <= 0n) return 0n
  if (tick >= FRAME_COUNT) return target

  return ceilDivide(target * BigInt(tick), BigInt(FRAME_COUNT))
}

function protectedAttempts(target, tick) {
  if (tick <= 0 || target <= 0n) return 0n
  if (target <= BigInt(LOCK_ATTEMPTS)) return target
  if (tick <= LOCK_PHASE_LAST_FRAME) {
    return BigInt(LOCK_ATTEMPTS)
  }
  if (tick >= FRAME_COUNT) return target

  const firstGroup = BigInt(LOCK_ATTEMPTS)
  const remaining = target - firstGroup
  const remainingFrame = BigInt(tick - LOCK_PHASE_LAST_FRAME)
  const remainingFrames = BigInt(FRAME_COUNT - LOCK_PHASE_LAST_FRAME)
  return firstGroup + ceilDivide(remaining * remainingFrame, remainingFrames)
}

/**
 * Return one deterministic visualisation frame for a non-negative tick.
 */
export function frameAt(model, tick) {
  if (!model || typeof model !== 'object' || typeof model.target !== 'bigint') {
    throw new TypeError('Нужна модель, созданная функцией makeModel.')
  }

  const normalizedTick = normalizeTick(tick)
  const target = model.target
  const rate = Number(model.rate)
  const lockEnabled = Boolean(model.lockEnabled)

  if (normalizedTick === 0 || target <= 0n) {
    return {
      attempts: 0n,
      blocks: 0n,
      elapsed: 0n,
      progress: 0,
      phase: 'idle',
    }
  }

  const attempts = lockEnabled
    ? protectedAttempts(target, normalizedTick)
    : runningAttempts(target, normalizedTick)
  const boundedAttempts = attempts > target ? target : attempts
  const blocks = lockEnabled ? blocksForAttempts(boundedAttempts, target) : 0n
  const elapsed = processingTime(boundedAttempts, rate) + blocks * LOCK_MICROSECONDS
  // Keep a little precision for the first five-attempt frame while doing the
  // ratio in BigInt arithmetic.  This remains finite even for very large
  // spaces.
  const progress = boundedAttempts >= target
    ? 100
    : Number((boundedAttempts * 1_000_000n) / target) / 10_000

  let phase = 'running'
  if (boundedAttempts >= target) {
    phase = 'complete'
  } else if (lockEnabled && normalizedTick >= FIRST_GROUP_FRAME && normalizedTick <= LOCK_PHASE_LAST_FRAME) {
    phase = 'locked'
  }

  return {
    attempts: boundedAttempts,
    blocks,
    elapsed,
    progress,
    phase,
  }
}

function groupedInteger(value) {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

function decimalPart(value, scale, digits = 2) {
  const integer = value / scale
  const remainder = value % scale
  if (remainder === 0n || digits === 0) return integer.toString()

  // `scale` is not always a power of ten (minutes and hours), so derive the
  // decimal digits by scaling the remainder before dividing.
  const decimalScale = 10n ** BigInt(digits)
  let fraction = ((remainder * decimalScale) / scale).toString().padStart(digits, '0')
  fraction = fraction.replace(/0+$/, '')
  if (!fraction) return integer.toString()
  return `${integer.toString()},${fraction}`
}

const COUNT_SUFFIXES = [
  '',
  'тыс.',
  'млн',
  'млрд',
  'трлн',
  'квадрлн',
  'квинтлн',
  'секстлн',
  'септлн',
  'октиллн',
  'нониллн',
  'дециллн',
]

/** Format a non-negative (or signed) integer count without converting it to Number. */
export function formatCount(value) {
  if (typeof value !== 'bigint') return '0'
  const count = value

  const sign = count < 0n ? '-' : ''
  const absolute = count < 0n ? -count : count
  const digits = absolute.toString()
  if (digits.length < 7) return `${sign}${groupedInteger(digits)}`

  const group = Math.floor((digits.length - 1) / 3)
  if (group >= COUNT_SUFFIXES.length) {
    return `${sign}10^${digits.length - 1}`
  }

  const scale = 10n ** BigInt(group * 3)
  const compact = decimalPart(absolute, scale, 2)
  return `${sign}${compact} ${COUNT_SUFFIXES[group]}`
}

function durationDecimal(value, scale, digits) {
  return decimalPart(value, scale, digits)
}

/** Format integer microseconds as a compact Russian duration. */
export function formatDuration(microseconds) {
  if (typeof microseconds !== 'bigint') return '0 с'
  const value = microseconds

  if (value <= 0n) return '0 с'
  if (value < 1_000n) return `${value} мкс`
  if (value < MICROSECONDS_PER_SECOND) {
    return `${durationDecimal(value, 1_000n, 3)} мс`
  }
  if (value < 60n * MICROSECONDS_PER_SECOND) {
    return `${durationDecimal(value, MICROSECONDS_PER_SECOND, 3)} с`
  }
  if (value < 3_600n * MICROSECONDS_PER_SECOND) {
    return `${durationDecimal(value, 60n * MICROSECONDS_PER_SECOND, 2)} мин`
  }
  if (value < 86_400n * MICROSECONDS_PER_SECOND) {
    return `${durationDecimal(value, 3_600n * MICROSECONDS_PER_SECOND, 2)} ч`
  }
  if (value < 365n * 86_400n * MICROSECONDS_PER_SECOND) {
    return `${durationDecimal(value, 86_400n * MICROSECONDS_PER_SECOND, 2)} дн`
  }

  const yearScale = 365n * 86_400n * MICROSECONDS_PER_SECOND
  const wholeYears = value / yearScale
  if (wholeYears >= 1_000_000n) {
    return `${formatCount(wholeYears)} лет`
  }

  const years = durationDecimal(value, yearScale, 2)
  return `${years} лет`
}

