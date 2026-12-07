// 横轴不变量：今日永远是 5 个文本（00:00 / 06:00 / 12:00 / 18:00 / 末端），
// 末端在实时数据时＝当前时刻（落在 0~1 的真实位置），休市回退时＝24:00（整天轴）；
// 空数据、1 个点都一样；多日窗口固定 6 档。改 gold-chart.js 先过这组测试。
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildChartData, emptyChart, rangeLabels, todayAxis } from '../utils/gold-chart.js'

const ts = (iso) => Math.floor(new Date(iso).getTime() / 1000)
const point = (iso, price) => ({ timestamp: ts(iso), price })

test('空数据的今日横轴仍有 5 个文本', () => {
	const chart = emptyChart('today')
	assert.equal(chart.xLabels.length, 5)
	assert.deepEqual(chart.xLabels.slice(0, 4), ['00:00', '06:00', '12:00', '18:00'])
	assert.match(chart.xLabels[4], /^\d{2}:\d{2}$/)
	assert.equal(emptyChart('today', false).xLabels.length, 0)
})

test('今日有数据时仍是 5 个，末端＝当前时刻且落在真实位置', () => {
	const text = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
	const before = new Date()
	const chart = buildChartData({
		points: [point('2026-11-19T10:00:00', 860), point('2026-11-19T21:05:00', 861)]
	}, 'today')
	const after = new Date()
	assert.equal(chart.xLabels.length, 5)
	assert.deepEqual(chart.xLabels.slice(0, 4), ['00:00', '06:00', '12:00', '18:00'])
	assert.ok([text(before), text(after)].includes(chart.xLabels[4]), `末端 ${chart.xLabels[4]} 不是当前时间`)
	assert.equal(chart.labelRatios.length, 5)
	assert.ok(chart.labelRatios[4] > 0 && chart.labelRatios[4] <= 1, `末端比例 ${chart.labelRatios[4]} 超出 0~1`)
})

test('休市回退锚到 source_date，末端为 24:00（整天轴，数据按真实钟点落位）', () => {
	const chart = buildChartData({
		points: [point('2026-11-18T00:00:00', 860), point('2026-11-18T02:30:00', 861)],
		isFallback: true,
		sourceDate: '2026-11-18'
	}, 'today')
	assert.deepEqual(chart.xLabels.slice(0, 4), ['00:00', '06:00', '12:00', '18:00'])
	assert.equal(chart.xLabels[4], '24:00')
	assert.equal(chart.labelRatios[4], 1)
	// 02:30 的点应落在整天轴的 10.4% 附近，而不是铺满
	const lastRatio = chart.ratios[chart.ratios.length - 1]
	assert.ok(lastRatio > 0.09 && lastRatio < 0.12, `02:30 的比例 ${lastRatio} 不对`)
})

test('点数多少都不影响今日刻度数量（1 / 2 / 48）', () => {
	for (const count of [1, 2, 48]) {
		const points = Array.from({ length: count }, (_, i) => point('2026-11-19T10:00:00', 860 + i))
		assert.equal(buildChartData({ points }, 'today').xLabels.length, 5)
	}
})

test('今日刻度永不过滤：没有真实数据点也不减档', () => {
	const chart = buildChartData({ points: [] }, 'today')
	assert.equal(chart.xLabels.length, 5)
})

test('todayAxis：实时末档＝当前时刻，回退末档＝24:00', () => {
	const start = ts('2026-11-19T00:00:00')
	const live = todayAxis(start, ts('2026-11-19T12:30:00'), false)
	assert.equal(live.xLabels.length, 5)
	assert.equal(live.labelRatios.length, 5)
	assert.equal(live.labelRatios[0], 0)
	assert.ok(live.labelRatios[4] > 0 && live.labelRatios[4] <= 1)

	const fallback = todayAxis(start, ts('2026-11-19T02:30:00'), true)
	assert.equal(fallback.xLabels[4], '24:00')
	assert.equal(fallback.labelRatios[4], 1)
})

test('多日窗口固定 6 档', () => {
	for (const range of ['5d', '7d', '30d']) {
		assert.equal(rangeLabels(range).length, 6)
		assert.equal(emptyChart(range).xLabels.length, 6)
		const points = [point('2026-11-19T10:00:00', 860)]
		assert.equal(buildChartData({ points }, range).xLabels.length, 6)
	}
})
