<template>
	<view class="coin-chart" @touchstart="onTouchStart" @touchmove.stop.prevent="onTouchMove" @touchend="onTouchEnd" @touchcancel="onTouchEnd" @mousemove="onHover" @mouseleave="onLeave">
		<!-- #ifdef MP-WEIXIN -->
		<canvas
			id="coinChart"
			type="2d"
			class="coin-chart__canvas"
			disable-scroll
			:style="{ width: (collapsed ? 0 : canvasWidth) + 'px', height: (collapsed ? 0 : canvasHeight) + 'px' }"
		/>
		<!-- #endif -->
		<!-- #ifndef MP-WEIXIN -->
		<canvas
			id="coinChart"
			canvas-id="coinChart"
			class="coin-chart__canvas"
			disable-scroll
			:style="{ width: (collapsed ? 0 : canvasWidth) + 'px', height: (collapsed ? 0 : canvasHeight) + 'px' }"
		/>
		<!-- #endif -->
		<view v-if="dotVisible" class="coin-chart__dot" :style="{ left: dotLeft + 'px', top: dotTop + 'px' }">
			<view class="coin-chart__halo" />
			<view class="coin-chart__core" />
			<view class="coin-chart__hole" />
		</view>
		<view
			v-if="tipVisible"
			class="coin-chart__tip"
			:style="{ left: tipLeft + 'px', top: tipTop + 'px' }"
		>
			<text class="coin-chart__tip-time">{{ tipTime }}</text>
			<text class="coin-chart__tip-price">¥{{ tipPrice }}</text>
		</view>

	</view>
</template>

<script>
import { fixedFiveTickAxis } from '@/utils/gold-chart.js'

const PAD_LEFT = 44
const PAD_RIGHT = 24
const PAD_TOP = 10
const PAD_BOTTOM = 34
const GRID_EXTRA = 15

function roundRect(ctx, x, y, w, h, r) {
	ctx.beginPath()
	ctx.moveTo(x + r, y)
	ctx.lineTo(x + w - r, y)
	ctx.arcTo(x + w, y, x + w, y + r, r)
	ctx.lineTo(x + w, y + h - r)
	ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
	ctx.lineTo(x + r, y + h)
	ctx.arcTo(x, y + h, x, y + h - r, r)
	ctx.lineTo(x, y + r)
	ctx.arcTo(x, y, x + r, y, r)
	ctx.closePath()
}

// 2D canvas 适配层：把老式 ctx.setXxx() 调用映射到 2D 属性，其余方法直接转发
function make2dCtx(ctx) {
	const api = {
		setFillStyle(value) { ctx.fillStyle = value },
		setStrokeStyle(value) { ctx.strokeStyle = value },
		setLineWidth(value) { ctx.lineWidth = value },
		setLineDash(value) { if (ctx.setLineDash) ctx.setLineDash(value || []) },
		setFontSize(value) { ctx.font = value + 'px sans-serif' },
		setTextAlign(value) { ctx.textAlign = value },
		setTextBaseline(value) { ctx.textBaseline = value },
		setLineJoin(value) { ctx.lineJoin = value },
		setLineCap(value) { ctx.lineCap = value },
		setGlobalAlpha(value) { ctx.globalAlpha = value },
		draw() {}
	}
	const forward = ['beginPath', 'moveTo', 'lineTo', 'arc', 'arcTo', 'closePath', 'fill', 'stroke',
		'clearRect', 'fillText', 'createLinearGradient', 'save', 'restore', 'translate', 'scale', 'measureText']
	forward.forEach((name) => {
		if (typeof ctx[name] === 'function') api[name] = ctx[name].bind(ctx)
	})
	return api
}

function niceStep(raw) {
	const value = Math.max(raw, 0.0001)
	const power = Math.pow(10, Math.floor(Math.log10(value)))
	const unit = value / power
	const nice = [1, 2, 2.5, 3, 4, 5, 6, 8, 10].find((item) => item >= unit) || 10
	return nice * power
}

export default {
	name: 'coin-chart',
	props: {
		collapsed: { type: Boolean, default: false },
		points: {
			type: Array,
			default: () => []
		},
		xLabels: {
			type: Array,
			default: () => []
		},
		height: {
			type: Number,
			default: 500
		},
		interactive: {
			type: Boolean,
			default: false
		},
		timeLabels: {
			type: Array,
			default: () => []
		},
		snapToLabels: {
			type: Boolean,
			default: false
		},
		xRatios: {
			type: Array,
			default: () => []
		},
		labelRatios: {
			type: Array,
			default: () => null
		},
		labelPoints: {
			type: Array,
			default: () => null
		},
		freePointer: {
			type: Boolean,
			default: false
		},
		// 今日金币图使用固定 5 档纵轴；其他页面/周期保持原有自适应刻度
		anchorCurrent: {
			type: Boolean,
			default: false
		}
	},
	data() {
		return {
			canvasWidth: 0,
			canvasHeight: 0,
			dotLeft: 0,
			dotTop: 0,
			dotVisible: false,
			tipVisible: false,
			scrubStartX: 0,
			scrubMoved: false,
			scrubStamp: 0,
			tipLeft: 0,
			tipTop: 0,
			tipTime: '',
			tipPrice: '',
			activeIndex: -1,
			highlightIndex: -1,
			ctx2d: null,
			dpr: 1,
			axisStyle: '',
			axisWidth: 0,
			plotLeft: 0,
			plotWidth: 0
		}
	},
	watch: {
		points() {
			this.activeIndex = -1
			this.highlightIndex = -1
			this.tipVisible = false
			this.redraw()
		},
		xLabels() {
			this.redraw()
		},
		collapsed() {
			if (this.collapsed) {
				this.dotVisible = false
				this.tipVisible = false
			} else {
				this.redraw()
			}
		}
	},
	mounted() {
		const system = uni.getSystemInfoSync()
		this.canvasWidth = Math.round(system.windowWidth - (system.windowWidth * 64) / 750)
		this.canvasHeight = Math.round((this.height / 750) * system.windowWidth)
		this.axisWidth = this.canvasWidth - PAD_LEFT - PAD_RIGHT
		this.$nextTick(() => {
			// #ifdef MP-WEIXIN
			this.init2d()
			// #endif
			this.watchVisible()
			// #ifndef MP-WEIXIN
			uni.createSelectorQuery()
				.in(this)
				.select('.coin-chart')
				.boundingClientRect((rect) => {
					if (rect && rect.width) {
						this.canvasWidth = Math.round(rect.width)
						this.axisWidth = this.canvasWidth - PAD_LEFT - PAD_RIGHT
					}
					this.redraw()
				})
				.exec()
			// #endif
		})
	},
	beforeDestroy() {
		clearTimeout(this._timer)
	},
	methods: {
		// 对外：确保画布可用并重绘（页面 onShow、弹窗关闭、重新可见时调用）
		refresh() {
			if (this._destroyed) return
			const hasPoint = (this.points || []).length > 0
			const hasAxis = (this.xLabels || []).length > 0
			if (!hasPoint && !hasAxis) return
			this.ensureCanvas(() => this.draw())
		},
		// 画布/上下文丢了就重新初始化，避免 0 尺寸或失效 ctx 画到空气里
		ensureCanvas(done) {
			if (this._destroyed) return
			// #ifdef MP-WEIXIN
			if (this.ctx2d && this.canvasWidth && this.canvasHeight) {
				done && done()
				return
			}
			// 重建进行中：只记一个标记，完成后统一画一次，避免重复排队
			if (this._initPending) {
				this._needDraw = true
				return
			}
			this._initPending = true
			this.init2d(0, () => {
				this._initPending = false
				this._needDraw = false
				if (!this._destroyed) this.draw()
			})
			return
			// #endif
			done && done()
		},
		// 图表重新进入可视区（切后台回来、滚动回来、弹窗关闭）时补一次重绘
		watchVisible() {
			// #ifdef MP-WEIXIN
			if (this._io || typeof uni.createIntersectionObserver !== 'function') return
			try {
				this._io = uni.createIntersectionObserver(this, { thresholds: [0.01] })
				this._io.relativeToViewport({ bottom: 40, top: 40 }).observe('.coin-chart', (res) => {
					if (this._destroyed || !res || !res.intersectionRatio) return
					const now = Date.now()
					if (now - (this._visStamp || 0) < 500) return
					this._visStamp = now
					this.refresh()
				})
			} catch (e) {
				// 个别基础库不支持组件维度观察：不影响首屏绘制，直接跳过
				this._io = null
				console.warn('[coin-chart] 可见性监听创建失败', e && (e.message || e.errMsg || e))
			}
			// #endif
		},
		// 小程序端必须用 2D canvas（同层渲染），否则原生 canvas 会盖住弹层与按钮
		init2d(retry = 0, done) {
			// #ifdef MP-WEIXIN
			if (this._destroyed) {
				if (done) done()
				return
			}
			uni.createSelectorQuery()
				.in(this)
				.select('#coinChart')
				.fields({ node: true, size: true })
				.exec((res) => {
					if (this._destroyed) {
						if (done) done()
						return
					}
					const item = res && res[0]
					const width = item && Math.round(item.width)
					const height = item && Math.round(item.height)
					if (!item || !item.node || !width || !height) {
						if (retry < 40) {
							clearTimeout(this._retryTimer)
							this._retryTimer = setTimeout(() => this.init2d(retry + 1, done), 80)
						} else if (done) done()
						return
					}
					const system = uni.getSystemInfoSync()
					const dpr = system.pixelRatio || 2
					const canvas = item.node
					canvas.width = width * dpr
					canvas.height = height * dpr
					const ctx = canvas.getContext('2d')
					ctx.scale(dpr, dpr)
					this.ctx2d = ctx
					this.dpr = dpr
					this.canvasWidth = width
					this.canvasHeight = height
					this.axisWidth = width - PAD_LEFT - PAD_RIGHT
					this.draw()
					if (done) done()
				})
			// #endif
		},
		getCtx() {
			if (this.ctx2d) return make2dCtx(this.ctx2d)
			// #ifdef MP-WEIXIN
			// 2D 画布初始化前不要回退到 createCanvasContext：
			// 那个会走原生层，画出来会盖住弹层与底部按钮
			return null
			// #endif
			// #ifndef MP-WEIXIN
			return uni.createCanvasContext('coinChart', this)
			// #endif
		},
		pointIndexByRatio(ratio) {
			const total = (this.points || []).length
			if (total < 2) return -1
			const ratios = this.xRatios && this.xRatios.length === total ? this.xRatios : null
			if (ratios) {
				let best = 0
				let gap = 1
				ratios.forEach((item, index) => {
					const diff = Math.abs(Number(item) - ratio)
					if (diff < gap) {
						gap = diff
						best = index
					}
				})
				return best
			}
			const labels = this.xLabels || []
			if (this.snapToLabels && labels.length > 1) {
				const labelIndex = Math.round(Math.max(0, Math.min(1, ratio)) * (labels.length - 1))
				return this.pointIndexByLabel(labelIndex)
			}
			return Math.round(Math.max(0, Math.min(1, ratio)) * (total - 1))
		},
		labelXs() {
			const labels = this.xLabels || []
			if (labels.length < 2) return []
			const plotWidth = this.plotWidth || 0
			const width = this.canvasWidth || 0
			const lr = this.labelRatios && this.labelRatios.length === labels.length ? this.labelRatios : null
			const widths = labels.map((label) => String(label).length * 5.9)
			const xs = labels.map((label, index) => {
				const ratio = lr ? Number(lr[index]) : index / (labels.length - 1)
				const rawX = PAD_LEFT + Math.max(0, Math.min(1, ratio)) * plotWidth
				return Math.max(widths[index] / 2 + 2, Math.min(width - widths[index] / 2 - 2, rawX))
			})
			// 从右往左推开：保证相邻标签至少留 8px 间隙（原逻辑把未来整点钳到 100% 会叠成一团）
			for (let i = xs.length - 2; i >= 0; i--) {
				const gap = (widths[i] + widths[i + 1]) / 2 + 8
				if (xs[i] > xs[i + 1] - gap) xs[i] = xs[i + 1] - gap
			}
			for (let i = 0; i < xs.length; i++) {
				const minX = widths[i] / 2 + 2
				if (xs[i] < minX) xs[i] = minX
			}
			return xs
		},
		labelX(index) {
			const labels = this.xLabels || []
			if (labels.length < 2 || index < 0) return 0
			const xs = this.labelXs()
			return xs[index] === undefined ? 0 : xs[index]
		},
		pointIndexByLabel(labelIndex) {
			const total = (this.points || []).length
			const labels = (this.xLabels || []).length
			if (labels < 2 || total < 2) return -1
			return Math.round((labelIndex / (labels - 1)) * (total - 1))
		},
		onTouchStart(event) {
			if (!this.interactive) return
			const touch = (event.touches && event.touches[0]) || event
			this.scrubStartX = touch && touch.x !== undefined ? touch.x : (touch ? touch.clientX : 0)
			this.scrubMoved = false
			this.onTouch(event)
		},
		onTouchMove(event) {
			if (!this.interactive) return
			const touch = (event.touches && event.touches[0]) || event
			if (!touch) return
			const x = touch.x !== undefined ? touch.x : touch.clientX
			if (typeof x === 'number' && Math.abs(x - this.scrubStartX) > 6) this.scrubMoved = true
			const now = Date.now()
			if (now - this.scrubStamp < 30) return
			this.scrubStamp = now
			this.onTouch(event)
		},
		onTouchEnd() {
			// 拖动结束后收起提示，单击则保留（保持原来的点击查看行为）
			if (!this.scrubMoved) return
			this.tipVisible = false
			this.activeIndex = -1
			this.highlightIndex = -1
			this.draw()
		},
		onTouch(event) {
			if (!this.interactive) return
			const touch = (event.touches && event.touches[0]) || (event.changedTouches && event.changedTouches[0]) || event
			if (!touch) return
			const x = touch.x !== undefined ? touch.x : touch.clientX
			if (!this.plotWidth) return
			const ratio = Math.max(0, Math.min(1, (x - this.plotLeft) / this.plotWidth))
			// 曲线覆盖范围之外的空白区域不可点：那里没有数据
			const span = this.xRatios && this.xRatios.length === (this.points || []).length ? this.xRatios : null
			if (span && span.length) {
				let min = Number(span[0])
				let max = Number(span[0])
				span.forEach((v) => {
					const n = Number(v)
					if (Number.isFinite(n)) {
						if (n < min) min = n
						if (n > max) max = n
					}
				})
				if (ratio < min - 0.004 || ratio > max + 0.004) {
					this.highlightIndex = -1
					this.activeIndex = -1
					this.tipVisible = false
					this.draw()
					return
				}
			}
			const labels = this.xLabels || []
			if (this.snapToLabels && labels.length > 1) {
				this.selectLabel(Math.round(ratio * (labels.length - 1)))
				return
			}
			const lp = this.labelPoints && this.labelPoints.length === labels.length ? this.labelPoints : null
			if (labels.length > 1) {
				const lr = this.labelRatios && this.labelRatios.length === labels.length ? this.labelRatios : null
				if (lr) {
					// 用「标签实际画在哪个 x」找最近的一个，避免标签被推开后高亮对不上
					const xs = this.labelXs()
					const plotWidth = this.plotWidth || 1
					const touchX = PAD_LEFT + ratio * plotWidth
					let best = 0
					let gap = 12
					xs.forEach((item, index) => {
						const diff = Math.abs(item - touchX)
						if (diff < gap) {
							gap = diff
							best = index
						}
					})
					this.highlightIndex = best
				} else {
					this.highlightIndex = Math.round(ratio * (labels.length - 1))
				}
			} else {
				this.highlightIndex = -1
			}
			if (lp && this.highlightIndex >= 0) {
				const target = lp[this.highlightIndex]
				if (target === null || target === undefined || target < 0) {
					// 该刻度当天没有数据：不显示提示框/圆点/竖线
					this.highlightIndex = -1
					this.tipVisible = false
					this.activeIndex = -1
					this.draw()
					return
				}
				this.selectIndex(Number(target))
				return
			}
			const ratios = this.xRatios && this.xRatios.length === (this.points || []).length ? this.xRatios : null
			if (ratios) {
				let best = 0
				let gap = 1
				ratios.forEach((item, index) => {
					const diff = Math.abs(Number(item) - ratio)
					if (diff < gap) {
						gap = diff
						best = index
					}
				})
				this.selectIndex(best)
				return
			}
			this.selectIndex(Math.round(ratio * ((this.points || []).length - 1)))
		},
		onHover(event) {
			if (!this.interactive) return
			if (event.touches && event.touches.length) return
			this.onTouch(event)
		},
		onLeave() {
			this.tipVisible = false
			this.highlightIndex = -1
		},
		selectLabel(labelIndex) {
			if (!this.interactive) return
			this.highlightIndex = this.snapToLabels ? labelIndex : -1
			this.selectIndex(this.pointIndexByLabel(labelIndex))
		},
		selectIndex(index) {
			const points = this.points || []
			if (index < 0 || index >= points.length) return
			this.activeIndex = index
			this.showTip(index)
			this.draw()
		},
		showTip(index) {
			const points = this.points || []
			const value = points[index]
			if (value === undefined) {
				this.tipVisible = false
				return
			}
			const ratios = this.xRatios && this.xRatios.length === points.length ? this.xRatios : null
			const xOf = (i) => this.plotLeft + (ratios
				? Math.max(0, Math.min(1, Number(ratios[i]) || 0))
				: i / (points.length - 1)) * this.plotWidth
			const tipW = Math.max(62, String(this.timeLabels && this.timeLabels[index] || '').length * 5.6 + 14)
			const anchorX = xOf(index)
			const left = Math.min(Math.max(anchorX - tipW / 2, 4), this.canvasWidth - tipW - 4)
			// 提示框纵向位置固定（不随所指点高低跳动）
			this.tipLeft = left
			this.tipTop = PAD_TOP + 8
			if (this.snapToLabels && this.highlightIndex >= 0 && this.xLabels && this.xLabels[this.highlightIndex]) {
				this.tipTime = this.xLabels[this.highlightIndex]
			} else {
				this.tipTime = (this.timeLabels && this.timeLabels[index]) || ''
			}''
			this.tipPrice = Number(value).toFixed(2)
			this.tipVisible = true
		},
		redraw() {
			clearTimeout(this._timer)
			this._timer = setTimeout(() => this.ensureCanvas(() => this.draw()), 60)
		},
		draw() {
			const width = this.canvasWidth
			const height = this.canvasHeight
			if (!width || !height) return
			const ctx = this.getCtx()
			if (!ctx) return
			ctx.clearRect(0, 0, width, height)
			const points = this.points || []
			const emptyLabels = this.xLabels || []
			const anyWidth = width - PAD_LEFT - PAD_RIGHT
			const anyHeight = height - PAD_TOP - PAD_BOTTOM
			if (!points.length) {
				this.plotLeft = PAD_LEFT
				this.plotWidth = anyWidth
				this.dotVisible = false
				if (emptyLabels.length > 1) {
					// 没有数据也保留网格与横轴，避免整块空白
					ctx.setLineWidth(1)
					ctx.setStrokeStyle('#E9E4DF')
					ctx.setLineDash([5, 5], 0)
					for (let i = 0; i <= 4; i++) {
						const y = PAD_TOP + (anyHeight / 4) * i
						ctx.beginPath()
						ctx.moveTo(PAD_LEFT, y)
						ctx.lineTo(PAD_LEFT + anyWidth + GRID_EXTRA, y)
						ctx.stroke()
					}
					ctx.setLineDash([0, 0], 0)
					ctx.setFontSize(11)
					ctx.setTextAlign('center')
					ctx.setFillStyle('#111111')
					emptyLabels.forEach((label, index) => {
						ctx.fillText(label, this.labelX(index), height - 15)
					})
				}
				if (!this.ctx2d) ctx.draw()
				return
			}
			const plotWidth = width - PAD_LEFT - PAD_RIGHT
			const plotHeight = height - PAD_TOP - PAD_BOTTOM
			const dataMin = Math.min.apply(null, points)
			const dataMax = Math.max.apply(null, points)
			const fixedAxis = this.anchorCurrent ? fixedFiveTickAxis(points) : null
			let step
			let bottom
			let top
			let decimals
			if (fixedAxis) {
				step = fixedAxis.step
				bottom = fixedAxis.bottom
				top = fixedAxis.top
				decimals = fixedAxis.decimals
			} else {
				const range = dataMax - dataMin < 0.01 ? 1 : dataMax - dataMin
				step = niceStep(range / 4)
				bottom = Math.floor(dataMin / step) * step
				let guard = 0
				while (bottom + step * 4 < dataMax && guard < 20) {
					step = niceStep(step * 1.01)
					bottom = Math.floor(dataMin / step) * step
					guard += 1
				}
				top = bottom + step * 4
				decimals = Number.isInteger(step) ? 0 : 1
			}
			this._axis = { top, bottom }
			const ticks = fixedAxis ? fixedAxis.ticks : [0, 1, 2, 3, 4].map((index) => bottom + step * index)
			this.plotLeft = PAD_LEFT
			this.plotWidth = plotWidth
			const ratios = this.xRatios && this.xRatios.length === points.length ? this.xRatios : null
			const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0))
			const xOf = (index) => PAD_LEFT + (ratios ? clamp01(ratios[index]) : index / (points.length - 1)) * plotWidth
			const yOf = (value) => PAD_TOP + ((top - value) / (top - bottom)) * plotHeight
			const tickText = (value) => {
				const text = value.toFixed(decimals)
				return decimals > 0 ? text.replace(/\.0+$/, '') : text
			}

			ctx.setLineWidth(1)
			ctx.setStrokeStyle('#E9E4DF')
			ctx.setLineDash([5, 5], 0)
			ticks.forEach((value) => {
				const y = yOf(value)
				ctx.beginPath()
				ctx.moveTo(PAD_LEFT, y)
				ctx.lineTo(PAD_LEFT + plotWidth + GRID_EXTRA, y)
				ctx.stroke()
			})
			ctx.setLineDash([0, 0], 0)

			ctx.setFontSize(12)
			ctx.setFillStyle('#111111')
			ctx.setTextAlign('right')
			ticks.forEach((value) => {
				ctx.fillText(tickText(value), PAD_LEFT - 8, yOf(value) + 4)
			})

			if (points.length > 1) {
			const area = ctx.createLinearGradient(0, PAD_TOP, 0, PAD_TOP + plotHeight)
			area.addColorStop(0, 'rgba(255, 64, 86, 0.18)')
			area.addColorStop(1, 'rgba(255, 64, 86, 0.02)')
			ctx.beginPath()
			ctx.moveTo(xOf(0), yOf(points[0]))
			for (let index = 1; index < points.length; index++) {
				ctx.lineTo(xOf(index), yOf(points[index]))
			}
			ctx.lineTo(xOf(points.length - 1), PAD_TOP + plotHeight)
			ctx.lineTo(xOf(0), PAD_TOP + plotHeight)
			ctx.closePath()
			ctx.setFillStyle(area)
			ctx.fill()
			}

			const endY = yOf(points[points.length - 1])
			ctx.beginPath()
			ctx.moveTo(PAD_LEFT, endY)
			ctx.lineTo(PAD_LEFT + plotWidth + GRID_EXTRA, endY)
			ctx.setStrokeStyle('#F0B9C4')
			ctx.setLineWidth(1)
			ctx.setLineDash([6, 5], 0)
			ctx.stroke()
			ctx.setLineDash([0, 0], 0)

			if (points.length > 1) {
			ctx.beginPath()
			ctx.moveTo(xOf(0), yOf(points[0]))
			for (let index = 1; index < points.length; index++) {
				ctx.lineTo(xOf(index), yOf(points[index]))
			}
			ctx.setStrokeStyle('#FF4056')
			ctx.setLineWidth(2)
			ctx.setLineJoin('round')
			ctx.setLineCap('round')
			ctx.stroke()
			}

			// 默认竖线与高亮刻度中心对齐；freePointer（今日）时直接跟随数据点
			const crossX = this.activeIndex >= 0
				? (this.freePointer || this.highlightIndex < 0 ? xOf(this.activeIndex) : this.labelX(this.highlightIndex))
				: -1
			if (this.activeIndex >= 0) {
				const ax = crossX
				const ay = yOf(points[this.activeIndex])
				ctx.beginPath()
				ctx.moveTo(ax, PAD_TOP)
				ctx.lineTo(ax, PAD_TOP + plotHeight)
				ctx.setStrokeStyle('#A8A29A')
				ctx.setLineWidth(1)
				ctx.setLineDash([4, 5], 0)
				ctx.stroke()
				ctx.setLineDash([0, 0], 0)

				ctx.beginPath()
				ctx.arc(ax, ay, 3.5, 0, Math.PI * 2)
				ctx.setFillStyle('#FF4056')
				ctx.fill()
			}

			const labels = this.xLabels || []
			if (labels.length > 1) {
				const labelY = height - 15
				ctx.setFontSize(11)
				labels.forEach((label, index) => {
					const textWidth = String(label).length * 5.9
					const x = this.labelX(index)
					const isOn = this.freePointer
						? crossX >= 0 && Math.abs(crossX - x) <= 3
						: this.highlightIndex === index
					if (isOn) {
						const w = textWidth + 10
						ctx.setFillStyle('#3A4763')
						roundRect(ctx, x - w / 2, labelY - 12, w, 18, 4)
						ctx.fill()
					}
					ctx.setFillStyle(isOn ? '#FFFFFF' : '#111111')
					ctx.setTextAlign('center')
					ctx.fillText(label, x, labelY)
					if (isOn) {
						ctx.fillText(label, x + 0.4, labelY)
					}
				})
			}

			const endX = xOf(points.length - 1)
			this.dotLeft = endX
			this.dotTop = endY
			this.dotVisible = true

			if (!this.ctx2d) ctx.draw()
		}
	}
}
</script>

<style lang="scss" scoped>
.coin-chart {
	position: relative;
	width: 100%;

	&__canvas {
		display: block;
	}

	&__tip {
		position: absolute;
		box-sizing: border-box;
		min-width: 62px;
		height: 41px;
		padding: 3px 6px;
		border-radius: 6px;
		background: #334369;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		pointer-events: none;
	}

	&__tip-time {
		font-size: 10px;
		color: #CBD3E3;
		line-height: 13px;
		white-space: nowrap;
	}

	&__tip-price {
		font-size: 14px;
		font-weight: 700;
		color: #FFFFFF;
		line-height: 18px;
		white-space: nowrap;
	}

	&__dot {
		position: absolute;
		width: 8px;
		height: 8px;
		margin-left: -4px;
		margin-top: -4px;
		pointer-events: none;
	}

	&__halo {
		position: absolute;
		left: 0;
		top: 0;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #FF4056;
		opacity: 0;
		transform: scale(0.06);
		animation: coin-dot-halo 1.1s ease-in-out infinite;
	}

	&__core {
		position: absolute;
		left: 0;
		top: 0;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #FF4056;
	}

	&__hole {
		position: absolute;
		left: 2px;
		top: 2px;
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: #FEC4CB;
		opacity: 0;
		transform: scale(0);
		animation: coin-dot-hole 1.1s ease-in-out infinite;
	}
}

@keyframes coin-dot-halo {
	0% {
		transform: scale(0.06);
		opacity: 0;
	}

	50% {
		transform: scale(1.7);
		opacity: 0.36;
	}

	100% {
		transform: scale(0.06);
		opacity: 0;
	}
}

@keyframes coin-dot-hole {
	0% {
		transform: scale(0);
		opacity: 0;
	}

	50% {
		transform: scale(1);
		opacity: 1;
	}

	100% {
		transform: scale(0);
		opacity: 0;
	}
}
</style>
