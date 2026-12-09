// 横轴不变量（定稿，不要再改）：今日固定 5 个文本 00:00 / 06:00 / 12:00 / 18:00 / 当前时刻，
// 且 5 个刻度「按序号平均分布」= 0 / 25 / 50 / 75 / 100%。
// 不要按「真实时刻/24h」去定位刻度：未到的整点会被钳到 100%，和当前时刻叠成一团（回归过两次）。
// 今日数据窗口 = 当天 00:00 → 现在（休市回退时 → 最后一个数据点），曲线铺满整宽。
// 改 gold-chart.js 先过这组测试。
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildChartData, emptyChart, rangeLabels, todayAxis } from '../utils/gold-chart.js'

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

test('空数据的今日横轴仍有 5 个文本且平均分布', () => {
	const chart = emptyChart('today')
	assert.deepEqual(chart.xLabels.slice(0, 4), ['00:00', '06:00', '12:00', '18:00'])
	assert.match(chart.xLabels[4], /^\d{2}:\d{2}$/)
	assertEven(chart.xLabels, chart.labelRatios)
	assert.equal(emptyChart('today', false).xLabels.length, 0)
})

test('今日有数据时仍是 5 个，末端＝当前时刻，刻度平均分布', () => {
	const text = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
	const before = new Date()
	const chart = buildChartData({
		points: [point('2026-11-19T10:00:00', 860), point('2026-11-19T21:05:00', 861)]
	}, 'today')
	const after = new Date()
	assert.deepEqual(chart.xLabels.slice(0, 4), ['00:00', '06:00', '12:00', '18:00'])
	assert.ok([text(before), text(after)].includes(chart.xLabels[4]), `末端 ${chart.xLabels[4]} 不是当前时间`)
	assertEven(chart.xLabels, chart.labelRatios)
})

test('今日曲线铺满整宽：最后一个数据点落在 100%', () => {
	const now = Date.now()
	const chart = buildChartData({
		points: [{ timestamp: Math.floor((now - 3 * 3600e3) / 1000), price: 860 }, { timestamp: Math.floor(now / 1000), price: 861 }]
	}, 'today')
	const lastRatio = chart.ratios[chart.ratios.length - 1]
	assert.ok(lastRatio > 0.999, `最后一个点比例 ${lastRatio}，窗口应截止到最后一个点`)
})

test('休市回退锚到 source_date，刻度仍平均分布', () => {
	const chart = buildChartData({
		points: [point('2026-11-18T00:00:00', 860), point('2026-11-18T02:30:00', 861)],
		isFallback: true,
		sourceDate: '2026-11-18'
	}, 'today')
	assert.deepEqual(chart.xLabels.slice(0, 4), ['00:00', '06:00', '12:00', '18:00'])
	assert.match(chart.xLabels[4], /^\d{2}:\d{2}$/)
	assertEven(chart.xLabels, chart.labelRatios)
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

test('todayAxis：刻度恒为 0/25/50/75/100%，末档写当前时钟', () => {
	const start = ts('2026-11-19T00:00:00')
	const live = todayAxis(start, ts('2026-11-19T12:30:00'))
	assert.deepEqual(live.labelRatios, EVEN)
	assert.match(live.xLabels[4], /^\d{2}:\d{2}$/)

	// 回退数据（endTs 早于现在）也照样平均分布，不按真实时刻挤到左侧
	const fallback = todayAxis(start, ts('2026-11-19T02:30:00'))
	assert.deepEqual(fallback.labelRatios, EVEN)
	assert.match(fallback.xLabels[4], /^\d{2}:\d{2}$/)
})

test('多日窗口固定 6 档', () => {
	for (const range of ['5d', '7d', '30d']) {
		assert.equal(rangeLabels(range).length, 6)
		assert.equal(emptyChart(range).xLabels.length, 6)
		const points = [point('2026-11-19T10:00:00', 860)]
		assert.equal(buildChartData({ points }, range).xLabels.length, 6)
	}
})
