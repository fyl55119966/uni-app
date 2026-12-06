// 横轴不变量：今日永远是 5 个文本（00:00 / 06:00 / 12:00 / 18:00 / 末端 HH:mm），
// 空数据、1 个点、休市回退都一样；多日窗口固定 6 档。改 gold-chart.js 先过这组测试。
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

test('今日有数据时仍是 5 个，末端跟当前时间走', () => {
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
	assert.equal(chart.labelRatios[4], 1)
})

test('休市回退锚到 source_date，末端仍是当前时钟（和页面 clock 一致）', () => {
	const text = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
	const before = new Date()
	const chart = buildChartData({
		points: [point('2026-11-18T15:00:00', 860), point('2026-11-18T15:30:00', 861)],
		isFallback: true,
		sourceDate: '2026-11-18'
	}, 'today')
	const after = new Date()
	assert.deepEqual(chart.xLabels.slice(0, 4), ['00:00', '06:00', '12:00', '18:00'])
	assert.ok([text(before), text(after)].includes(chart.xLabels[4]), `末端 ${chart.xLabels[4]} 不是当前时间`)
	assert.equal(chart.labelRatios[4], 1)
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

test('todayAxis 末端比例固定为 1', () => {
	const axis = todayAxis(ts('2026-11-19T00:00:00'), ts('2026-11-19T12:30:00'))
	assert.equal(axis.xLabels.length, 5)
	assert.equal(axis.labelRatios.length, 5)
	assert.equal(axis.labelRatios[0], 0)
	assert.equal(axis.labelRatios[4], 1)
})

test('多日窗口固定 6 档', () => {
	for (const range of ['5d', '7d', '30d']) {
		assert.equal(rangeLabels(range).length, 6)
		assert.equal(emptyChart(range).xLabels.length, 6)
		const points = [point('2026-11-19T10:00:00', 860)]
		assert.equal(buildChartData({ points }, range).xLabels.length, 6)
	}
})
