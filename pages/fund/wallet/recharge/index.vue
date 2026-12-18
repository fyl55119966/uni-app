<template>
	
	<view class="page-root">
		<nav-bar title="充值" bg="#FDF9F1" back-icon="/static/icons/ic-back-dark.png" custom-back @back="goBack" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view class="card card--record" @click="records">
			<view class="record">
				<image class="record__icon" src="/static/icons/wal-record.png" mode="aspectFit" />
				<text class="record__text">转账记录</text>
			</view>
			<text class="record__arrow">›</text>
		</view>

		<view class="card card--amount">
			<text class="card__label">金额</text>
			<view class="amount">
				<text class="amount__sign">¥</text>
				<input v-model="amount" class="amount__input" type="digit" placeholder="请输入金额"
					placeholder-class="amount__ph" />
				<image class="amount__scan" src="/static/icons/wal-scan.png" mode="aspectFit" @click="scanAmount" />
			</view>
		</view>

		<view class="card">
			<text class="card__label">请选择支付方式</text>
			<view v-for="item in methods" :key="item.key" class="method" @click="chooseMethod(item.key)">
				<image class="method__icon" :class="{ 'is-wide': item.wide }" :src="item.icon" mode="aspectFit" />
				<text class="method__name">{{ item.name }}</text>
				<text v-if="item.tag" class="method__tag">{{ item.tag }}</text>
				<view class="method__radio" :class="{ 'is-on': method === item.key }" />
			</view>
			<text class="card__note">单笔 50,000 元以内请使用支付宝支付</text>
		</view>

		<view class="tips">
			<image class="tips__icon" src="/static/icons/wal-shield.png" mode="aspectFit" />
			<text class="tips__text">资金安全有保障，充值过程中如有问题，可联系客服协助处理。</text>
		</view>

		

		
	</view>
		</scroll-view>
		<view class="bar">
			<view class="bar__btn" :class="{ 'is-disabled': !canSubmit }" @click="submit">确认充值</view>
		</view>
		<view v-if="showGuide" class="mask" @click="showGuide = false">
			<view class="sheet" @click.stop>
				<text class="sheet__title">使用说明</text>
				<scroll-view class="sheet__body" scroll-y :show-scrollbar="false">
					<text class="sheet__h">一、余额提交说明</text>
					<text class="sheet__p">1、请确认数额及账户信息，确保正确无误！</text>
					<text class="sheet__p">2、提交完成后，操作是无法撤销的，因此请在确认无误后再执行，以免发生不必要的损失</text>
					<text class="sheet__p">3、支付宝充值提交成功后，余额实时到账；如遇特殊情况未到账，请及时联系客服处理，感谢您的理解与支持！</text>
					<text class="sheet__p">4、大额转账（单笔超过 5 万元）为线下汇款，非实时到账：请按订单页面展示的收款信息完成转账，并务必填写订单专属的转账附言，财务核对银行流水确认到账后（通常为工作日审核），余额才会更新到账。</text>
					<text class="sheet__h">二、提现说明</text>
					<text class="sheet__p">1、提现需支付 3+1% 的手续费，请结合自身实际情况按需使用！</text>
				</scroll-view>
				<view class="sheet__agree" @click="agreed = !agreed">
					<view class="sheet__box" :class="{ 'is-on': agreed }">
						<text v-if="agreed" class="sheet__tick">✓</text>
					</view>
					<text class="sheet__agree-text">我已知晓并接受上述说明</text>
				</view>
				<view class="sheet__actions">
					<view class="sheet__ghost" @click="showGuide = false">取消</view>
					<view class="sheet__primary" :class="{ 'is-disabled': !agreed }" @click="confirmPay">确定</view>
				</view>
			</view>
		</view>
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { recharge } from '@/api/wallet.js'
import { basicConfig } from '@/api/public.js'

export default {
	components: { navBar },
	data() {
		return {
			amount: '',
			method: 'alipay',
			methods: [],
			allMethods: [
				{ key: 'wechat', name: '微信支付', icon: '/pages/fund/static/wechat.png', configKey: 'pay_weixin_open' },
				{ key: 'alipay', name: '支付宝支付', icon: '/pages/fund/static/alipay.png', configKey: 'ali_pay_status' }
			],
			showGuide: false,
			agreed: false
		}
	},
	computed: {
		canSubmit() {
			return Number(this.amount) > 0
		}
	},
	onLoad() {
		this.loadMethods()
	},
	methods: {
		async loadMethods() {
			try {
				const res = await basicConfig()
				const cfg = (res && res.data) || {}
				const isOn = (value) => value === undefined || value === null || value === ''
					? true
					: (Number(value) === 1 || value === true || value === '1')
				const list = this.allMethods.filter((item) => isOn(cfg[item.configKey]))
				this.methods = list
				if (!list.length) this.method = ''
				else if (!list.some((item) => item.key === this.method)) this.method = list[0].key
			} catch (error) {
				this.methods = []
				this.method = ''
				uni.showToast({ title: (error && error.message) || '支付方式加载失败', icon: 'none' })
			}
		},
		chooseMethod(key) {
			this.method = key
		},
		records() {
			uni.navigateTo({ url: '/pages/fund/wallet/records/index' })
		},
		goBack() {
			const pages = getCurrentPages()
			const prev = pages.length > 1 ? pages[pages.length - 2] : null
			const prevRoute = String((prev && prev.route) || '').replace(/^\//, '').split('?')[0]
			if (prevRoute === 'pages/fund/wallet/index') {
				uni.navigateBack()
				return
			}
			uni.redirectTo({ url: '/pages/fund/wallet/index' })
		},
		scanAmount() {
			if (typeof uni.scanCode !== 'function') {
				return uni.showToast({ title: '请手动输入金额', icon: 'none' })
			}
			uni.scanCode({
				success: () => uni.showToast({ title: '请手动输入金额', icon: 'none' }),
				fail: () => uni.showToast({ title: '请手动输入金额', icon: 'none' })
			})
		},
		submit() {
			if (!this.canSubmit) return uni.showToast({ title: '请输入充值金额', icon: 'none' })
			if (!this.method) return uni.showToast({ title: '暂无可用的支付方式', icon: 'none' })
			this.agreed = false
			this.showGuide = true
		},
		confirmPay() {
			if (!this.agreed) return
			this.showGuide = false
			if (this.method === 'wechat') {
				// TODO 微信支付：待后端提供下单/支付参数接口后接入
				return uni.showToast({ title: '微信支付接口待接入', icon: 'none' })
			}
			uni.navigateTo({ url: '/pages/fund/wallet/recharge-guide/index' })
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(200rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.card {
	margin: 22rpx 24rpx 0;
	padding: 22rpx 26rpx;
	background: #FFFFFF;
	border-radius: 14rpx;

	&--amount {
		padding: 30rpx 26rpx;
	}

	&--record {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 92rpx;
		padding: 0 26rpx;
		box-sizing: border-box;
	}

	&__label {
		display: block;
		font-size: 28rpx;
		line-height: 40rpx;
		color: #2B2B2B;
	}

	&__note {
		display: block;
		margin-top: 8rpx;
		font-size: 22rpx;
		color: #B9B4AC;
	}
}

.record {
	display: flex;
	align-items: center;

	&__icon {
		width: 36rpx;
		height: 36rpx;
		margin-right: 12rpx;
	}

	&__text {
		font-size: 28rpx;
		color: #4A4A4A;
	}

	&__arrow {
		font-size: 30rpx;
		color: #C9C4BA;
	}
}

.amount {
	display: flex;
	align-items: center;
	margin-top: 26rpx;

	&__sign {
		margin-right: 12rpx;
		font-size: 54rpx;
		font-weight: 500;
		line-height: 1;
		color: #B07D18;
	}

	&__input {
		flex: 1;
		height: 64rpx;
		font-size: 36rpx;
		font-weight: 400;
		color: #2B2B2B;
	}

	&__ph {
		font-size: 36rpx;
		font-weight: 400;
		color: #808080;
	}

	&__scan {
		width: 44rpx;
		height: 44rpx;
		margin-left: 16rpx;
	}
}

.method {
	display: flex;
	align-items: center;
	padding: 26rpx 0;

	&__icon {
		width: 52rpx;
		height: 52rpx;
		margin-right: 16rpx;
		border-radius: 12rpx;

		&.is-wide {
			padding: 8rpx;
			background: #FFFFFF;
			border: 1rpx solid #EDEDED;
			box-sizing: border-box;
		}
	}

	&__name {
		flex: 1;
		font-size: 30rpx;
		color: #2B2B2B;
	}

	&__tag {
		margin-right: 12rpx;
		padding: 2rpx 10rpx;
		border-radius: 6rpx;
		background: #FFF3E0;
		font-size: 20rpx;
		color: #B07D18;
	}

	&.is-disabled {
		.method__icon {
			opacity: 0.32;
		}

		.method__name {
			color: #B9B4AC;
		}

		.method__tag {
			opacity: 0.45;
		}

		.method__radio {
			border-color: #E8E6E1;
		}
	}

	&__radio {
		width: 36rpx;
		height: 36rpx;
		border: 2rpx solid #D8D8D8;
		border-radius: 50%;
		box-sizing: border-box;

		&.is-on {
			border-color: #07A88B;
			background: radial-gradient(circle, #07A88B 0 9rpx, transparent 9rpx);
		}
	}
}

.tips {
	display: flex;
	align-items: flex-start;
	margin: 24rpx 24rpx 0;

	&__icon {
		flex: none;
		width: 28rpx;
		height: 28rpx;
		margin-right: 10rpx;
		margin-top: 4rpx;
	}

	&__text {
		flex: 1;
		font-size: 22rpx;
		line-height: 1.6;
		color: #8A7A5A;
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 16rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;

	&__btn {
		height: 92rpx;
		line-height: 92rpx;
		text-align: center;
		border-radius: 12rpx;
		background: $gold-gradient;
		font-size: 32rpx;
		font-weight: 700;
		color: #352811;

		&.is-disabled {
			background: #E5E1D8;
			color: #B9B4AC;
		}
	}
}

.mask {
	position: fixed;
	left: 0;
	top: 0;
	right: 0;
	bottom: 0;
	z-index: 300;
	display: flex;
	align-items: flex-end;
	background: rgba(0, 0, 0, 0.45);
}

.sheet {
	width: 100%;
	padding: 32rpx 32rpx calc(24rpx + env(safe-area-inset-bottom));
	background: #FFFFFF;
	border-radius: 24rpx 24rpx 0 0;
	box-sizing: border-box;

	&__title {
		display: block;
		text-align: center;
		font-size: 34rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__body {
		max-height: 60vh;
		margin-top: 24rpx;

		&::-webkit-scrollbar {
			display: none;
			width: 0;
			height: 0;
		}
	}

	&__h {
		display: block;
		margin-top: 20rpx;
		font-size: 30rpx;
		font-weight: 700;
		color: #2B2B2B;

		&:first-child {
			margin-top: 0;
		}
	}

	&__p {
		display: block;
		margin-top: 14rpx;
		font-size: 28rpx;
		line-height: 1.75;
		color: #2B2B2B;
	}

	&__agree {
		display: flex;
		align-items: center;
		margin-top: 24rpx;
	}

	&__box {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 32rpx;
		height: 32rpx;
		margin-right: 12rpx;
		border: 2rpx solid #CFCCC5;
		border-radius: 6rpx;
		box-sizing: border-box;

		&.is-on {
			border-color: #D9A133;
			background: #D9A133;
		}
	}

	&__tick {
		font-size: 22rpx;
		font-weight: 700;
		color: #FFFFFF;
	}

	&__agree-text {
		font-size: 26rpx;
		color: #4A4A4A;
	}

	&__actions {
		display: flex;
		margin-top: 24rpx;
	}

	&__ghost,
	&__primary {
		flex: 1;
		height: 88rpx;
		line-height: 88rpx;
		text-align: center;
		border-radius: 12rpx;
		font-size: 30rpx;
	}

	&__ghost {
		margin-right: 16rpx;
		background: #F2F1EF;
		color: #4A4A4A;
	}

	&__primary {
		background: $gold-gradient;
		color: #352811;
		font-weight: 600;

		&.is-disabled {
			background: #EBE8E2;
			color: #B9B4AC;
		}
	}
}


.page-root {
	display: flex;
	flex-direction: column;
	height: 100vh;
	overflow: hidden;
}

.page-scroll {
	flex: 1;
	width: 100%;
	height: 0;
}
</style>
