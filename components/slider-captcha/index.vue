<template>
	<view v-if="visible" class="sc">
		<view class="sc__mask" @click="close" />
		<view class="sc__box">
			<view class="sc__head">
				<text class="sc__title">安全验证</text>
				<text class="sc__close" @click="close">✕</text>
			</view>
			<text class="sc__tip">{{ errorTip || '拖动滑块完成拼图' }}</text>

			<view class="sc__img-wrap" :style="{ height: imgHeight + 'px' }">
				<image v-if="bg" class="sc__bg" :src="bg" mode="aspectFill" />
				<image v-if="bg" class="sc__piece" :src="piece" mode="aspectFill"
					:style="{ left: pieceLeft + 'px', top: pieceTop + 'px', width: pieceSize + 'px', height: pieceSize + 'px' }" />
				<view v-if="loading" class="sc__loading">
					<text class="sc__loading-text">加载中…</text>
				</view>
			</view>

			<view class="sc__bar">
				<view class="sc__bar-fill" :style="{ width: offset + 'px' }" />
				<view class="sc__bar-thumb" :class="{ 'is-drag': dragging }"
					:style="{ transform: 'translateX(' + offset + 'px)' }"
					@touchstart.stop="onStart" @touchmove.stop.prevent="onMove" @touchend.stop="onEnd"
					@mousedown.stop="onStartMouse">
					<text class="sc__bar-icon">→</text>
				</view>
				<text v-if="!dragging && !offset" class="sc__bar-text">向右滑动完成验证</text>
			</view>

			<view class="sc__foot">
				<text class="sc__refresh" @click="refresh">换一张</text>
			</view>
		</view>
	</view>
</template>

<script>
	import { aesEncrypt } from './ase.js'
	import { getSliderCaptcha, checkSliderCaptcha } from '@/api/auth.js'

	const IMG_W = 310 // aj-captcha 校验用的基准宽度
	const IMG_H = 155

	export default {
		name: 'SliderCaptcha',
		props: {
			visible: { type: Boolean, default: false },
			captchaType: { type: String, default: 'blockPuzzle' }
		},
		data() {
			return {
				loading: false,
				bg: '',
				piece: '',
				token: '',
				secretKey: '',
				imgW: IMG_W,
				imgHeight: IMG_H,
				pieceSize: 50,
				pieceLeft: 0,
				pieceTop: 5,
				offset: 0,
				dragging: false,
				errorTip: '',
				startX: 0,
				startOffset: 0,
				finished: false
			}
		},
		watch: {
			visible(v) {
				if (v) this.refresh()
			}
		},
		mounted() {
			if (this.visible) this.refresh()
		},
		methods: {
			close() {
				if (this.dragging) return
				this.$emit('update:visible', false)
				this.$emit('close')
			},
			measure() {
				const query = uni.createSelectorQuery().in(this)
				query.select('.sc__img-wrap').boundingClientRect((rect) => {
					if (rect && rect.width) {
						this.imgW = rect.width
						this.imgHeight = rect.height || (rect.width * IMG_H / IMG_W)
						this.pieceSize = Math.round(this.imgW * 50 / IMG_W)
					}
				}).exec()
			},
			async refresh() {
				this.finished = false
				this.offset = 0
				this.errorTip = ''
				this.loading = true
				try {
					const data = await getSliderCaptcha({ captchaType: this.captchaType, ts: Date.now() })
					this.bg = 'data:image/jpeg;base64,' + (data.originalImageBase64 || '')
					this.piece = 'data:image/jpeg;base64,' + (data.jigsawImageBase64 || '')
					this.token = data.token || ''
					this.secretKey = data.secretKey || ''
					this.pieceTop = Math.round(this.imgHeight * 5 / IMG_H)
					this.pieceLeft = Math.round(this.imgW * 0.55)
					this.$nextTick(() => this.measure())
				} catch (e) {
					this.bg = ''
					this.piece = ''
					this.errorTip = (e && e.message) || '加载失败，请重试'
				} finally {
					this.loading = false
				}
			},
			onStart(e) {
				if (this.loading || this.finished || !this.bg) return
				this.startX = (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX) || 0
				this.startOffset = this.offset
				this.dragging = true
				this.errorTip = ''
			},
			onStartMouse(e) {
				this.onStart(e)
			},
			onMove(e) {
				if (!this.dragging) return
				const x = (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX) || 0
				const max = this.imgW - this.pieceSize
				const next = Math.max(0, Math.min(max, this.startOffset + (x - this.startX)))
				this.offset = next
			},
			async onEnd() {
				if (!this.dragging) return
				this.dragging = false
				if (this.offset < 6) return
				this.submit()
			},
			async submit() {
				if (!this.token) {
					this.refresh()
					return
				}
				// 换算到 310 基准宽度，与 aj-captcha 服务端一致
				const x = Math.round(this.offset * IMG_W / this.imgW)
				const plain = JSON.stringify({ x, y: 5 })
				const pointJson = this.secretKey ? aesEncrypt(plain, this.secretKey) : plain
				const captchaVerification = this.secretKey
					? aesEncrypt(this.token + '---' + plain, this.secretKey)
					: this.token + '---' + plain
				this.loading = true
				try {
					await checkSliderCaptcha({ captchaType: this.captchaType, pointJson, token: this.token })
					this.finished = true
					this.$emit('success', { captchaType: this.captchaType, captchaVerification })
					this.$emit('update:visible', false)
				} catch (e) {
					this.errorTip = (e && e.message) || '验证失败，请重试'
					setTimeout(() => this.refresh(), 600)
				} finally {
					this.loading = false
				}
			}
		}
	}
</script>

<style lang="scss" scoped>
	.sc {
		position: fixed;
		inset: 0;
		z-index: 999;

		&__mask {
			position: absolute;
			inset: 0;
			background: rgba(0, 0, 0, .45);
		}

		&__box {
			position: absolute;
			left: 50%;
			top: 50%;
			width: 622rpx;
			padding: 28rpx 28rpx 20rpx;
			transform: translate(-50%, -50%);
			background: #FFFFFF;
			border-radius: 24rpx;
			box-sizing: border-box;
		}

		&__head {
			display: flex;
			align-items: center;
			justify-content: space-between;
		}

		&__title {
			font-size: 32rpx;
			font-weight: 700;
			color: #2B2B2B;
		}

		&__close {
			font-size: 28rpx;
			color: #999;
			padding: 4rpx 8rpx;
		}

		&__tip {
			display: block;
			margin-top: 8rpx;
			font-size: 24rpx;
			color: #9A9284;
		}

		&__img-wrap {
			position: relative;
			margin-top: 16rpx;
			border-radius: 12rpx;
			overflow: hidden;
			background: #F5F2EA;
		}

		&__bg {
			width: 100%;
			height: 100%;
		}

		&__piece {
			position: absolute;
			border-radius: 4rpx;
			box-shadow: 0 0 6rpx rgba(0, 0, 0, .35);
		}

		&__loading {
			position: absolute;
			inset: 0;
			display: flex;
			align-items: center;
			justify-content: center;
			background: rgba(255, 255, 255, .7);
		}

		&__loading-text {
			font-size: 24rpx;
			color: #8A8172;
		}

		&__bar {
			position: relative;
			height: 84rpx;
			margin-top: 20rpx;
			border-radius: 42rpx;
			background: #F7F3EA;
			border: 1rpx solid #EFE8D7;
			overflow: hidden;
		}

		&__bar-fill {
			position: absolute;
			left: 0;
			top: 0;
			bottom: 0;
			background: #F3E3BE;
		}

		&__bar-thumb {
			position: absolute;
			left: 0;
			top: 0;
			display: flex;
			align-items: center;
			justify-content: center;
			width: 84rpx;
			height: 84rpx;
			border-radius: 50%;
			background: #FFFFFF;
			border: 1rpx solid #E9DFC9;
			box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, .08);

			&.is-drag {
				background: #FFF6E2;
			}
		}

		&__bar-icon {
			font-size: 30rpx;
			color: #A87820;
		}

		&__bar-text {
			position: absolute;
			left: 50%;
			top: 50%;
			transform: translate(-50%, -50%);
			font-size: 24rpx;
			color: #A79E8E;
			pointer-events: none;
		}

		&__foot {
			display: flex;
			justify-content: flex-end;
			margin-top: 12rpx;
		}

		&__refresh {
			font-size: 24rpx;
			color: #A87820;
		}
	}
</style>
