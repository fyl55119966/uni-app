// 横轴不变量（定稿，不要再改）：今日固定 5 个刻度，位置按序号平均分布 0/25/50/75/100%；
// 中间三档取「该位置的真实时刻」并取整到 15 分钟，末档 = 窗口末端（实时=现在，休市回退=最后一个数据点）。
// 例：00:55 → 00:00 / 00:15 / 00:30 / 00:45 / 00:55；09:30 → 00:00 / 02:30 / 04:45 / 07:15 / 09:30。
// 改 gold-chart.js 先过这组测试。
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildChartData, emptyChart, fixedFiveTickAxis, rangeLabels, todayAxis } from '../utils/gold-chart.js'

const ts = (iso) => Math.floor(new Date(iso).getTime() / 1000)
const point = (iso, price) => ({ timestamp: ts(iso), price })
const EVEN = [0, 0.25, 0.5, 0.75, 1]

function assertEven(labels, ratios) {
	assert.equal(labels.length, 5)
	assert.equal(ratios.length, 5)
	ratios.forEach((ratio, index) => {
		assert.equal(Number(ratio), EVEN[index], `第 ${index} 个刻度比例 ${ratio} 不是平均分布`)
	})
}

function minutes(label) {
	const [hour, minute] = String(label).split(':').map(Number)
	return hour * 60 + minute
}

function assertIncreasing(labels, message) {
	for (let index = 1; index < labels.length; index++) {
		assert.ok(minutes(labels[index]) > minutes(labels[index - 1]), `${message}：${labels.join(' / ')} 不是严格递增`)
	}
}

test('空数据的今日横轴仍有 5 个文本且平均分布', () => {
	const chart = emptyChart('today')
	assert.equal(chart.xLabels.length, 5)
	assert.equal(chart.xLabels[0], '00:00')
	assert.match(chart.xLabels[4], /^\d{2}:\d{2}$/)
	assertEven(chart.xLabels, chart.labelRatios)
	assertIncreasing(chart.xLabels, '空数据今日刻度')
	assert.equal(emptyChart('today', false).xLabels.length, 0)
})

test('今日有数据时仍是 5 个，末端＝当前时刻，刻度平均分布', () => {
	const text = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
	const before = new Date()
	const chart = buildChartData({
		points: [point('2026-11-19T10:00:00', 860), point('2026-11-19T21:05:00', 861)]
	}, 'today')
	const after = new Date()
	assert.equal(chart.xLabels[0], '00:00')
	assert.ok([text(before), text(after)].includes(chart.xLabels[4]), `末端 ${chart.xLabels[4]} 不是当前时间`)
	assertEven(chart.xLabels, chart.labelRatios)
	assertIncreasing(chart.xLabels, '今日刻度')
})

test('今日曲线铺满整宽：最后一个数据点落在 100%', () => {
	const now = Date.now()
	const chart = buildChartData({
		points: [{ timestamp: Math.floor((now - 3 * 3600e3) / 1000), price: 860 }, { timestamp: Math.floor(now / 1000), price: 861 }]
	}, 'today')
	const lastRatio = chart.ratios[chart.ratios.length - 1]
	assert.ok(lastRatio > 0.99, `最后一个点比例 ${lastRatio}，窗口应截止到最后一个点`)
})

test('休市回退锚到 source_date，刻度仍平均分布', () => {
	const chart = buildChartData({
		points: [point('2026-11-18T00:00:00', 860), point('2026-11-18T02:30:00', 861)],
		isFallback: true,
		sourceDate: '2026-11-18'
	}, 'today')
	assert.equal(chart.xLabels[0], '00:00')
	assert.equal(chart.xLabels[4], '02:30')
	assertEven(chart.xLabels, chart.labelRatios)
	assertIncreasing(chart.xLabels, '休市回退刻度')
	assert.ok(chart.ratios[chart.ratios.length - 1] > 0.999)
})

test('点数多少都不影响今日刻度数量（1 / 2 / 48）', () => {
	for (const count of [1, 2, 48]) {
		const points = Array.from({ length: count }, (_, i) => point('2026-11-19T10:00:00', 860 + i))
		assertEven(buildChartData({ points }, 'today').xLabels, buildChartData({ points }, 'today').labelRatios)
	}
})

test('今日刻度永不过滤：没有真实数据点也不减档', () => {
	const chart = buildChartData({ points: [] }, 'today')
	assertEven(chart.xLabels, chart.labelRatios)
})

test('todayAxis：刻度恒为 0/25/50/75/100%，中间档取真实时刻并取整到 15 分钟', () => {
	const start = ts('2026-11-19T00:00:00')
	const short = todayAxis(start, start + 55 * 60)
	assert.deepEqual(short.xLabels, ['00:00', '00:15', '00:30', '00:45', '00:55'])
	assert.deepEqual(short.labelRatios, EVEN)

	const morning = todayAxis(start, start + 570 * 60)
	assert.deepEqual(morning.xLabels, ['00:00', '02:30', '04:45', '07:15', '09:30'])
	assert.deepEqual(morning.labelRatios, EVEN)

	// 回退数据（endTs 早于现在）也按同一套比例取时刻，不挤到左侧
	const fallback = todayAxis(start, start + 150 * 60)
	assert.deepEqual(fallback.xLabels, ['00:00', '00:45', '01:15', '02:00', '02:30'])
	assert.deepEqual(fallback.labelRatios, EVEN)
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
