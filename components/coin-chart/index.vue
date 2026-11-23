<template>
	<view class="coin-chart" @touchstart="onTouch" @touchmove="onTouch">
		<canvas
			id="coinChart"
			canvas-id="coinChart"
			class="coin-chart__canvas"
			:style="{ width: canvasWidth + 'px', height: canvasHeight + 'px' }"
		/>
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
			tipLeft: 0,
			tipTop: 0,
			tipTime: '',
			tipPrice: '',
			activeIndex: -1,
			highlightIndex: -1,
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
		}
	},
	mounted() {
		const system = uni.getSystemInfoSync()
		this.canvasWidth = Math.round(system.windowWidth - (system.windowWidth * 64) / 750)
		this.canvasHeight = Math.round((this.height / 750) * system.windowWidth)
		this.axisWidth = this.canvasWidth - PAD_LEFT - PAD_RIGHT
		this.$nextTick(() => {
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
		})
	},
	beforeDestroy() {
		clearTimeout(this._timer)
	},
	methods: {
		pointIndexByRatio(ratio) {
			const total = (this.points || []).length
			if (total < 2) return -1
			const labels = this.xLabels || []
			if (this.snapToLabels && labels.length > 1) {
				const labelIndex = Math.round(Math.max(0, Math.min(1, ratio)) * (labels.length - 1))
				return this.pointIndexByLabel(labelIndex)
			}
			return Math.round(Math.max(0, Math.min(1, ratio)) * (total - 1))
		},
		pointIndexByLabel(labelIndex) {
			const total = (this.points || []).length
			const labels = (this.xLabels || []).length
			if (labels < 2 || total < 2) return -1
			return Math.round((labelIndex / (labels - 1)) * (total - 1))
		},
		onTouch(event) {
			if (!this.interactive) return
			const touch = (event.touches && event.touches[0]) || (event.changedTouches && event.changedTouches[0])
			if (!touch) return
			const x = touch.x !== undefined ? touch.x : touch.clientX
			if (!this.plotWidth) return
			const ratio = Math.max(0, Math.min(1, (x - this.plotLeft) / this.plotWidth))
			const labels = this.xLabels || []
			if (this.snapToLabels && labels.length > 1) {
				this.selectLabel(Math.round(ratio * (labels.length - 1)))
				return
			}
			this.highlightIndex = -1
			this.selectIndex(Math.round(ratio * ((this.points || []).length - 1)))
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
			const xOf = (i) => this.plotLeft + (i / (points.length - 1)) * this.plotWidth
			const tipW = 108
			const left = Math.min(Math.max(xOf(index) - tipW / 2, 4), this.canvasWidth - tipW - 4)
			let top = PAD_TOP + 4
			if (this._axis) {
				const plotHeight = this.canvasHeight - PAD_TOP - PAD_BOTTOM
				const span = this._axis.top - this._axis.bottom || 1
				const y = PAD_TOP + ((this._axis.top - value) / span) * plotHeight
				top = Math.max(PAD_TOP, Math.min(y - 62, this.canvasHeight - PAD_BOTTOM - 56))
			}
			this.tipLeft = left
			this.tipTop = top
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
			this._timer = setTimeout(() => this.draw(), 60)
		},
		draw() {
			const width = this.canvasWidth
			const height = this.canvasHeight
			if (!width || !height) return
			const ctx = uni.createCanvasContext('coinChart', this)
			ctx.clearRect(0, 0, width, height)
			const points = this.points || []
			if (points.length < 2) {
				ctx.draw()
				return
			}
			const plotWidth = width - PAD_LEFT - PAD_RIGHT
			const plotHeight = height - PAD_TOP - PAD_BOTTOM
			const dataMin = Math.min.apply(null, points)
			const dataMax = Math.max.apply(null, points)
			const range = dataMax - dataMin < 0.01 ? 1 : dataMax - dataMin
			let step = niceStep(range / 4)
			let bottom = Math.floor(dataMin / step) * step
			let guard = 0
			while (bottom + step * 4 < dataMax && guard < 20) {
				step = niceStep(step * 1.01)
				bottom = Math.floor(dataMin / step) * step
				guard += 1
			}
			const top = bottom + step * 4
			this._axis = { top, bottom }
			const ticks = [0, 1, 2, 3, 4].map((index) => bottom + step * index)
			const decimals = Number.isInteger(step) ? 0 : 1
			this.plotLeft = PAD_LEFT
			this.plotWidth = plotWidth
			const xOf = (index) => PAD_LEFT + (index / (points.length - 1)) * plotWidth
			const yOf = (value) => PAD_TOP + ((top - value) / (top - bottom)) * plotHeight
			const tickText = (value) => value.toFixed(decimals)

			ctx.setLineWidth(1)
			ctx.setStrokeStyle('#F5EFE5')
			ctx.setLineDash([4, 3], 0)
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

			const endY = yOf(points[points.length - 1])
			ctx.beginPath()
			ctx.moveTo(PAD_LEFT, endY)
			ctx.lineTo(PAD_LEFT + plotWidth + GRID_EXTRA, endY)
			ctx.setStrokeStyle('#FFB9C2')
			ctx.setLineWidth(1)
			ctx.setLineDash([5, 3.5], 0)
			ctx.stroke()
			ctx.setLineDash([0, 0], 0)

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

			if (this.activeIndex >= 0) {
				const ax = xOf(this.activeIndex)
				const ay = yOf(points[this.activeIndex])
				ctx.beginPath()
				ctx.moveTo(ax, PAD_TOP)
				ctx.lineTo(ax, PAD_TOP + plotHeight)
				ctx.setStrokeStyle('#B9B3A8')
				ctx.setLineWidth(1)
				ctx.setLineDash([4, 4], 0)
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
					const x = xOf(Math.round((index / (labels.length - 1)) * (points.length - 1)))
					const textWidth = String(label).length * 5.9
					const isOn = this.highlightIndex === index
					if (isOn) {
						const w = textWidth + 8
						ctx.setFillStyle('#333D57')
						roundRect(ctx, x - w / 2, labelY - 11, w, 17, 4)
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

			ctx.draw()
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
		min-width: 100px;
		padding: 5px 8px 7px;
		border-radius: 5px;
		background: #3D4D78;
		display: flex;
		flex-direction: column;
		align-items: center;
		pointer-events: none;
	}

	&__tip-time {
		font-size: 12px;
		color: #DCE2F1;
		line-height: 17px;
	}

	&__tip-price {
		font-size: 17px;
		font-weight: 700;
		color: #FFFFFF;
		line-height: 21px;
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
