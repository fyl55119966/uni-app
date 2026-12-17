// 金币页 / 回收页共用的金价走势数据整理：把 /gold/trend 的原始点转成 coin-chart 需要的
// points(价格数组) + xLabels(刻度) + ratios(点位比例) 等结构。
// 说明：今日窗口「00:00 → 现在」，多日窗口「now-N天 → now」；后端 is_fallback 时按 source_date 锚定。

export const RANGE_DAYS = { today: 1, '5d': 5, '7d': 7, '30d': 30 }

// 今日横轴（对齐原站）：
// 1) 窗口 = 当天 00:00 → 最后一个数据点；
// 2) 刻度从 00:00 起按固定步长排到末端之前，步长 = 窗口时长 ÷ 4 取最接近的候选档位；
// 3) 落入末端前 10 分钟内的整刻度会挪到「末端 - 10 分钟」，不再直接丢弃；
// 4) 标签位置 = 距 00:00 的真实分钟数 ÷ 窗口总分钟数，不做等分。
// 例：00:29 以 5 分钟步长 → 00:00 / 00:05 / 00:10 / 00:15 / 00:19 / 00:29；
// 10:14 → 00:00 / 03:00 / 06:00 / 09:00 / 10:14；20:14 → 00:00 / 06:00 / 12:00 / 18:00 / 20:14。
const AXIS_STEPS = [1, 2, 5, 10, 15, 20, 30, 60, 120, 180, 240, 360, 720]
const AXIS_SLOTS = 4
const AXIS_END_GAP_MIN = 10

const pad2 = (value) => (value < 10 ? `0${value}` : `${value}`)

function hhmm(ts) {
	const d = new Date(ts * 1000)
	return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function rangeDays(range) {
	return RANGE_DAYS[range] || 1
}

// 今日窗口：当天 00:00 → 最后一个数据点；没有数据时截止到当前时间。
// 休市回退（is_fallback）时锚到 source_date 当天。
export function todayWindow(trend) {
	const list = (trend && trend.points) || []
	const fallbackDate = trend && trend.isFallback ? trend.sourceDate : ''
	const anchor = fallbackDate ? new Date(`${fallbackDate}T00:00:00`) : null
	const anchorOk = !!anchor && !Number.isNaN(anchor.getTime())
	const start = anchorOk ? new Date(anchor.getTime()) : new Date()
	start.setHours(0, 0, 0, 0)
	const startTs = start.getTime() / 1000
	const lastTs = list.reduce((max, item) => Math.max(max, Number(item.timestamp) || 0), 0)
	const endTs = lastTs > startTs ? lastTs : Date.now() / 1000
	return { startTs, endTs, span: endTs - startTs, lastTs, isFallback: !!fallbackDate }
}

function multiDayWindow(days) {
	const endTs = Date.now() / 1000
	return { startTs: endTs - days * 86400, endTs, span: days * 86400 }
}

// 刻度步长（分钟）：窗口时长 ÷ 4 取最接近的档位，对齐原站
// （00:29→5m、00:40→10m、13:30→3h、15:32→4h、20:14→6h）。
function pickAxisStep(spanMin) {
	const target = Math.max(0, Number(spanMin) || 0) / AXIS_SLOTS
	let best = AXIS_STEPS[0]
	AXIS_STEPS.forEach((step) => {
		// 距离相同时取更大的档位，避免挤出相邻标签
		if (Math.abs(step - target) <= Math.abs(best - target)) best = step
	})
	return best
}

// 今日横轴：刻度一直排到末端之前 + 末尾时刻；标签位置按真实时间比例（原站同款）。
export function todayAxis(startTs, endTs) {
	const start = Number(startTs) || 0
	const end = Math.max(start, Number(endTs) || start)
	const spanMin = (end - start) / 60
	const step = pickAxisStep(spanMin)
	const xLabels = []
	const labelRatios = []
	let lastMinute = 0
	const push = (minute) => {
		xLabels.push(hhmm(start + Math.round(minute * 60)))
		labelRatios.push(spanMin > 0 ? Math.min(1, minute / spanMin) : 0)
		lastMinute = minute
	}
	push(0)
	for (let minute = step; minute < spanMin; minute += step) {
		// 末尾 10 分钟内不保留原整刻度，改为贴近末端但不挤在一起的刻度
		if (minute > spanMin - AXIS_END_GAP_MIN) {
			const adjusted = spanMin - AXIS_END_GAP_MIN
			if (adjusted > lastMinute && adjusted < spanMin) push(adjusted)
			break
		}
		push(minute)
	}
	push(spanMin)
	return { xLabels, labelRatios }
}

// 固定 5 档纵轴（今日金币图定稿）：步长优先取小，保证「现价不低于 25% 高度、最高/最低点不裁」。
// 5 档 = 4 段；现价≥25% ⇒ bottom≤current-step；整数步长无法同时满足时取 1.5，刻度保留一位小数。
const FIXED_AXIS_FACTORS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
const roundAxis = (value) => Math.round(value * 1e6) / 1e6

function axisDecimals(step) {
	let decimals = 0
	while (decimals < 6 && Math.abs(step * Math.pow(10, decimals) - Math.round(step * Math.pow(10, decimals))) > 1e-6) {
		decimals += 1
	}
	return decimals
}

export function fixedFiveTickAxis(points) {
	const values = (points || []).map(Number).filter((item) => Number.isFinite(item))
	if (!values.length) return null
	const dataMin = Math.min.apply(null, values)
	const dataMax = Math.max.apply(null, values)
	const current = values[values.length - 1]
	let span = dataMax - dataMin
	if (span < 0.01) span = Math.max(Math.abs(current) * 0.004, 0.02)
	const pad = Math.max(span * 0.05, 0.01)

	const candidates = []
	for (let power = -4; power <= 4; power++) {
		const base = Math.pow(10, power)
		FIXED_AXIS_FACTORS.forEach((factor) => candidates.push(factor * base))
	}
	candidates.sort((a, b) => a - b)

	for (let index = 0; index < candidates.length; index++) {
		const step = candidates[index]
		const target = Math.min(dataMin - pad, current - step)
		const bottom = roundAxis(Math.floor(target / step + 1e-9) * step)
		const top = roundAxis(bottom + step * 4)
		if (top + 1e-9 >= dataMax + pad) {
			const decimals = axisDecimals(step)
			const ticks = [0, 1, 2, 3, 4].map((item) => roundAxis(bottom + step * item))
			return { bottom, top, step, decimals, ticks }
		}
	}

	// 理论到不了这里；兜底仍保持 5 档并覆盖全部数据
	const step = Math.max((dataMax - dataMin) / 4, 0.01)
	const bottom = Math.floor(dataMin / step) * step
	const decimals = axisDecimals(step)
	return {
		bottom,
		top: bottom + step * 4,
		step,
		decimals,
		ticks: [0, 1, 2, 3, 4].map((item) => bottom + step * item)
	}
}

export function rangeLabels(range) {
	const days = rangeDays(range)
	if (days === 1) {
		const { startTs, endTs } = todayWindow(null)
		return todayAxis(startTs, endTs).xLabels
	}
	// 近5/7/30日：固定 6 档，按窗口比例取日期（最后一档 = 今天）
	const count = 6
	const { startTs, endTs } = multiDayWindow(days)
	const labels = []
	for (let i = 0; i < count; i++) {
		const ts = startTs + ((endTs - startTs) * i) / (count - 1)
		const d = new Date(ts * 1000)
		labels.push(`${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`)
	}
	return labels
}

export function formatPointTime(item, trend) {
	const ts = Number(item && item.timestamp)
	const date = ts ? new Date(ts * 1000) : null
	const pad = (value) => (value < 10 ? `0${value}` : `${value}`)
	const granularity = Number(trend && trend.granularity) || 300
	if (date) {
		const day = `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
		if (granularity >= 86400) return day
		return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`
	}
	return (item && item.time) || ''
}

// 无数据时仍保留刻度，避免整块空白；withLabels=false 用于「还在加载」阶段不画刻度
export function emptyChart(range, withLabels = true) {
	let xLabels = []
	let labelRatios = null
	let labelPointIndex = null
	if (withLabels) {
		if (rangeDays(range) === 1) {
			const { startTs, endTs } = todayWindow(null)
			const axis = todayAxis(startTs, endTs)
			xLabels = axis.xLabels
			labelRatios = axis.labelRatios
		} else {
			xLabels = rangeLabels(range)
		}
	}
	return {
		points: [],
		xLabels,
		labelRatios,
		labelPointIndex: null,
		pointTimes: [],
		ratios: []
	}
}

export function buildChartData(trend, range) {
	const list = (trend && trend.points) || []
	if (!list.length) return emptyChart(range)

	const points = list.map((item) => item.price)
	const days = rangeDays(range)
	// 窗口只由 gold-chart 决定（今日为 00:00→最后一个数据点，含休市回退锚点），页面不要再各自改写
	const win = days === 1 ? todayWindow(trend) : multiDayWindow(days)
	const { startTs, endTs, span } = win
	const ratios = list.map((item) => {
		const ts = Number(item.timestamp) || 0
		if (!span || !ts) return 0
		return Math.max(0, Math.min(1, (ts - startTs) / span))
	})

	let xLabels = rangeLabels(range)
	let labelRatios = null
	let labelPointIndex = null
	if (days === 1) {
		// 今日刻度：00:00 起每 3 小时一个整点（超过 5 个改 6 小时）+ 末尾数据点时刻，位置按真实时间比例
		const axis = todayAxis(startTs, endTs)
		xLabels = axis.xLabels
		labelRatios = axis.labelRatios
	}
	if (days > 1 && xLabels.length > 1 && ratios.length) {
		const dayOfTs = (ts) => {
			const d = ts ? new Date(ts * 1000) : new Date()
			return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
		}
		const anchors = xLabels.map((label, index) => {
			const parts = String(label).split('-')
			const now = new Date()
			const month = Number(parts[0]) - 1
			const day = Number(parts[1])
			const year = month > now.getMonth() ? now.getFullYear() - 1 : now.getFullYear()
			return {
				day: Math.floor(Date.UTC(year, month, day) / 86400000),
				ratio: index / (xLabels.length - 1)
			}
		})
		const first = anchors[0]
		const last = anchors[anchors.length - 1]
		const mapped = list.map((item) => {
			const day = dayOfTs(Number(item.timestamp))
			if (day <= first.day) return 0
			if (day >= last.day) return 1
			for (let i = 0; i < anchors.length - 1; i++) {
				const a = anchors[i]
				const b = anchors[i + 1]
				if (day >= a.day && day <= b.day) {
					const span2 = b.day - a.day || 1
					return a.ratio + ((day - a.day) / span2) * (b.ratio - a.ratio)
				}
			}
			return 1
		})
		ratios.splice(0, ratios.length, ...mapped)
		// 只认「该刻度日期当天」的点；没有数据的刻度记 null（悬停不显示任何信息）
		labelPointIndex = anchors.map((anchorItem) => {
			let hit = null
			list.forEach((item, index) => {
				const day = dayOfTs(Number(item.timestamp))
				if (day === anchorItem.day) hit = index
			})
			return hit
		})
	}

	return {
		points,
		xLabels,
		labelRatios,
		labelPointIndex,
		pointTimes: list.map((item) => formatPointTime(item, trend)),
		ratios
	}
}
