// 横轴不变量（对齐原站）：今日 = 刻度排到末端前 + 末尾数据点，位置按真实时间比例（不是等分文本）。
// 步长 = 窗口时长 ÷ 4 取最接近的分钟/小时档位；末尾 10 分钟内的刻度挪到末端前 10 分钟：
//   00:29 → 00:00 / 00:05 / 00:10 / 00:15 / 00:19 / 00:29；00:40 → 00:00 / 00:10 / 00:20 / 00:30 / 00:40；
//   13:30 → 00:00 / 03:00 / 06:00 / 09:00 / 12:00 / 13:30；15:27 → 00:00 / 04:00 / 08:00 / 12:00 / 15:27；
//   20:14 → 00:00 / 06:00 / 12:00 / 18:00 / 20:14。
// 改 gold-chart.js 先过这组测试。
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildChartData, emptyChart, fixedFiveTickAxis, rangeLabels, todayAxis } from '../utils/gold-chart.js'

const ts = (iso) => Math.floor(new Date(iso).getTime() / 1000)
const point = (iso, price) => ({ timestamp: ts(iso), price })

function minutes(label) {
	const [hour, minute] = String(label).split(':').map(Number)
	return hour * 60 + minute
}

// 刻度结构：首档 00:00、末档 = 窗口末端、中间全是整点、位置 = 分钟 / 窗口分钟
function assertAxis(labels, ratios, startTs, endTs) {
	const spanMin = (endTs - startTs) / 60
	assert.ok(labels.length >= 2, `刻度太少：${labels.join(' / ')}`)
	assert.equal(labels.length, ratios.length)
	assert.equal(labels[0], '00:00')
	assert.equal(minutes(labels[labels.length - 1]), Math.round(spanMin))
	assert.equal(ratios[0], 0)
	assert.equal(ratios[ratios.length - 1], 1)
	for (let index = 1; index < labels.length; index += 1) {
		assert.ok(minutes(labels[index]) > minutes(labels[index - 1]), `${labels.join(' / ')} 不是严格递增`)
		assert.match(labels[index], /^\d{2}:\d{2}$/)
		assert.ok(ratios[index] > ratios[index - 1], `${ratios.join(' / ')} 不是严格递增`)
		if (index < labels.length - 1) assert.match(labels[index], /:\d{2}$/)
	}
	// 中间档的位置严格等于真实分钟比例（短窗口允许 5/10 分钟刻度）
	for (let index = 1; index < labels.length - 1; index += 1) {
		const ratio = Number(ratios[index])
		assert.ok(Math.abs(ratio - minutes(labels[index]) / spanMin) < 1e-9, `${labels[index]} 位置 ${ratio} 不等于时间比例`)
	}
}

function assertIncreasing(labels, message) {
	for (let index = 1; index < labels.length; index++) {
		assert.ok(minutes(labels[index]) > minutes(labels[index - 1]), `${message}：${labels.join(' / ')} 不是严格递增`)
	}
}

test('空数据的今日横轴：整点 + 末尾，位置按时间比例', () => {
	const chart = emptyChart('today')
	assert.equal(chart.xLabels[0], '00:00')
	assert.match(chart.xLabels[chart.xLabels.length - 1], /^\d{2}:\d{2}$/)
	assertIncreasing(chart.xLabels, '空数据今日刻度')
	assert.equal(emptyChart('today', false).xLabels.length, 0)
})

test('今日有数据：末端＝当前时刻，刻度严格递增且位置按真实时间比例', () => {
	const text = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
	const before = new Date()
	const chart = buildChartData({
		points: [point('2026-11-19T10:00:00', 860), point('2026-11-19T21:05:00', 861)]
	}, 'today')
	const after = new Date()
	assert.equal(chart.xLabels[0], '00:00')
	assert.ok([text(before), text(after)].includes(chart.xLabels[chart.xLabels.length - 1]), `末端 ${chart.xLabels[chart.xLabels.length - 1]} 不是当前时间`)
	assertIncreasing(chart.xLabels, '今日刻度')
	assert.equal(chart.labelRatios[chart.labelRatios.length - 1], 1)
	for (let index = 1; index < chart.xLabels.length - 1; index++) {
		assert.match(chart.xLabels[index], /^\d{2}:\d{2}$/)
	}
})

test('今日曲线铺满整宽：最后一个数据点落在 100%', () => {
	const now = Date.now()
	const chart = buildChartData({
		points: [{ timestamp: Math.floor((now - 3 * 3600e3) / 1000), price: 860 }, { timestamp: Math.floor(now / 1000), price: 861 }]
	}, 'today')
	const lastRatio = chart.ratios[chart.ratios.length - 1]
	assert.ok(lastRatio > 0.99, `最后一个点比例 ${lastRatio}，窗口应截止到最后一个点`)
})

test('休市回退锚到 source_date，刻度按该日小时数取整点', () => {
	const chart = buildChartData({
		points: [point('2026-11-18T00:00:00', 860), point('2026-11-18T02:30:00', 861)],
		isFallback: true,
		sourceDate: '2026-11-18'
	}, 'today')
	assert.equal(chart.xLabels[0], '00:00')
	assert.equal(chart.xLabels[chart.xLabels.length - 1], '02:30')
	assert.deepEqual(chart.xLabels, ['00:00', '00:30', '01:00', '01:30', '02:00', '02:30'])
	assert.ok(chart.ratios[chart.ratios.length - 1] > 0.999)
})

test('点数多少都不影响今日刻度（1 / 2 / 48）', () => {
	let baseline = null
	for (const count of [1, 2, 48]) {
		const points = Array.from({ length: count }, (_, i) => point('2026-11-19T10:00:00', 860 + i))
		const chart = buildChartData({ points }, 'today')
		if (!baseline) baseline = chart.xLabels
		assert.deepEqual(chart.xLabels, baseline)
		assertIncreasing(chart.xLabels, `${count} 个点的刻度`)
	}
})

test('todayAxis：整点排到末端前 + 末尾数据点，与原站一致', () => {
	const start = ts('2026-11-19T00:00:00')
	// 13:15：末尾 10 分钟保护只影响最后 10 分钟，12:00 保留
	const noon = todayAxis(start, start + 795 * 60)
	assert.deepEqual(noon.xLabels, ['00:00', '03:00', '06:00', '09:00', '12:00', '13:15'])
	assert.deepEqual(noon.labelRatios, [0, 180 / 795, 360 / 795, 540 / 795, 720 / 795, 1])

	// 13:30：12:00 离末端 90 分钟放得下 → 画出来（6 个刻度）
	const half = todayAxis(start, start + 810 * 60)
	assert.deepEqual(half.xLabels, ['00:00', '03:00', '06:00', '09:00', '12:00', '13:30'])
	assert.deepEqual(half.labelRatios, [0, 180 / 810, 360 / 810, 540 / 810, 720 / 810, 1])

	// 15:27：窗口 15.45 小时 ÷ 4 ≈ 3.9 → 最接近 4 小时一档
	const afternoon = todayAxis(start, start + 927 * 60)
	assert.deepEqual(afternoon.xLabels, ['00:00', '04:00', '08:00', '12:00', '15:27'])
	assert.deepEqual(afternoon.labelRatios, [0, 240 / 927, 480 / 927, 720 / 927, 1])

	// 20:14：窗口 20.23 小时 ÷ 4 ≈ 5.06 → 最接近 6 小时一档
	const evening = todayAxis(start, start + 1214 * 60)
	assert.deepEqual(evening.xLabels, ['00:00', '06:00', '12:00', '18:00', '20:14'])
	assert.deepEqual(evening.labelRatios, [0, 360 / 1214, 720 / 1214, 1080 / 1214, 1])

	const morning = todayAxis(start, start + 677 * 60)
	assert.deepEqual(morning.xLabels, ['00:00', '03:00', '06:00', '09:00', '11:17'])

	const short = todayAxis(start, start + 55 * 60)
	assert.deepEqual(short.xLabels, ['00:00', '00:15', '00:30', '00:45', '00:55'])
	assert.deepEqual(short.labelRatios, [0, 15 / 55, 30 / 55, 45 / 55, 1])

	const short29 = todayAxis(start, start + 29 * 60)
	assert.deepEqual(short29.xLabels, ['00:00', '00:05', '00:10', '00:15', '00:19', '00:29'])
	assert.deepEqual(short29.labelRatios, [0, 5 / 29, 10 / 29, 15 / 29, 19 / 29, 1])

	const short40 = todayAxis(start, start + 40 * 60)
	assert.deepEqual(short40.xLabels, ['00:00', '00:10', '00:20', '00:30', '00:40'])
	assert.deepEqual(short40.labelRatios, [0, 10 / 40, 20 / 40, 30 / 40, 1])

	const ten14 = todayAxis(start, start + 614 * 60)
	assert.deepEqual(ten14.xLabels, ['00:00', '03:00', '06:00', '09:00', '10:14'])

	const twenty30 = todayAxis(start, start + 1230 * 60)
	assert.deepEqual(twenty30.xLabels, ['00:00', '06:00', '12:00', '18:00', '20:30'])

	assertAxis(noon.xLabels, noon.labelRatios, start, start + 795 * 60)
	assertAxis(half.xLabels, half.labelRatios, start, start + 810 * 60)
	assertAxis(evening.xLabels, evening.labelRatios, start, start + 1214 * 60)
	assertAxis(morning.xLabels, morning.labelRatios, start, start + 677 * 60)
})

test('今日刻度永不过滤：没有真实数据点也不减档', () => {
	const chart = buildChartData({ points: [] }, 'today')
	assert.ok(chart.xLabels.length >= 2, `空数据刻度 ${chart.xLabels.join(' / ')}`)
	assert.equal(chart.xLabels[0], '00:00')
})

test('固定 5 档纵轴：现价≥25% 且高低点不裁', () => {
	const axis = fixedFiveTickAxis([805.2, 805.7, 806.4, 807.4, 808.8, 806.5, 805.73])
	assert.equal(axis.step, 1.5)
	assert.deepEqual(axis.ticks, [804, 805.5, 807, 808.5, 810])
	assert.equal(axis.decimals, 1)
	const percent = (805.73 - axis.bottom) / (axis.top - axis.bottom)
	assert.ok(percent >= 0.25, `现价高度 ${percent}`)
	assert.ok(axis.bottom <= 805.2 && axis.top >= 808.8)
})

test('多日窗口固定 6 档', () => {
	for (const range of ['5d', '7d', '30d']) {
		assert.equal(rangeLabels(range).length, 6)
		assert.equal(emptyChart(range).xLabels.length, 6)
		const points = [point('2026-11-19T10:00:00', 860)]
		assert.equal(buildChartData({ points }, range).xLabels.length, 6)
	}
})
