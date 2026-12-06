<template>
	<view class="page">
		<nav-bar title="收银台" />

		<view class="pay-price">
			<text class="pay-price__label">{{ stage === 'balance' ? '补尾款' : '支付定金' }}</text>
			<view class="price">
				<text class="unit">¥</text>
				<text class="num">{{ amountText }}</text>
			</view>
			<view v-if="countdown" class="count-down">支付剩余时间：{{ countdown }}</view>
		</view>

		<view class="payment">
			<view class="title">支付方式</view>
			<view v-for="item in methods" v-show="item.payStatus" :key="item.key" class="item"
				@click="selectMethod(item)">
				<view class="left">
					<view class="iconfont" :class="item.icon"></view>
					<view class="text">
						<view class="name">{{ item.name }}</view>
						<view v-if="item.key === 'balance'" class="info">
							可用余额 <text class="money">¥{{ Number(balance || 0).toFixed(2) }}</text>
						</view>
						<view v-else class="info">{{ item.desc }}</view>
					</view>
				</view>
				<view class="radio" :class="{ 'is-on': methodKey === item.key }" />
			</view>
		</view>

		<view class="debug">
			<text class="debug__label">模拟结果</text>
			<text class="debug__btn" @click="simulateFail">支付失败</text>
			<text class="debug__btn" @click="simulateTimeout">支付超时</text>
		</view>

		<view class="btn">
			<view class="button" :class="{ 'is-disabled': loading }" @click="pay">
				{{ loading ? '处理中…' : '确认支付' }}
			</view>
			<view class="wait-pay" @click="cancel">暂不支付</view>
		</view>

		<view v-if="showPwd" class="pwdpage">
			<view class="pwdpage__head">
				<text class="pwdpage__close" @click="showPwd = false">×</text>
				<text class="pwdpage__title">请输入支付密码</text>
			</view>

			<view class="pwdpage__body">
				<text class="pwdpage__label">{{ stage === 'balance' ? '支付尾款' : '支付商品款' }}</text>
				<view class="pwdpage__amount"><text class="pwdpage__sign">¥</text>{{ amountText }}</view>

				<view class="pwdpage__boxes">
					<view v-for="n in boxIndexes" :key="n" class="pwdpage__box">
						<view v-if="dotOn(n)" class="pwdpage__dot" />
					</view>
				</view>

				<view class="pwdpage__forgot" @click="goForgot">忘记密码？</view>
			</view>

			<view class="keypad">
				<view v-for="(k, i) in keys" :key="i" class="keypad__key" :class="keyClass(i)" @click="pressKey(i)">
					<text v-if="i === 11" class="keypad__del">×</text>
					<text v-else>{{ k }}</text>
				</view>
			</view>
		</view>

		<view v-if="showTransfer" class="mask" @click="showTransfer = false">
			<view class="dialog" @click.stop>
				<text class="dialog__title">大额转账</text>
				<view class="transfer">
					<view class="transfer__row"><text>收款户名</text><text>上金所有金店</text></view>
					<view class="transfer__row"><text>开户行</text><text>工商银行上海分行</text></view>
					<view class="transfer__row"><text>账号</text><text>1000 0000 0000 0000</text></view>
					<view class="transfer__row"><text>金额</text><text>¥{{ amountText }}</text></view>
					<view class="transfer__row"><text>附言</text><text>{{ orderNo }}</text></view>
				</view>
				<view class="upload" @click="uploadProof">
					<text class="upload__text">{{ proofPath ? '已选择凭证，点击重选' : '上传转账凭证' }}</text>
				</view>
				<view class="dialog__actions">
					<view class="dialog__ghost" @click="showTransfer = false">取消</view>
					<view class="dialog__primary" @click="submitTransfer">已转账，提交凭证</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getOrder, payOrder, failOrder, timeoutOrder } from '@/api/order.js'
import { getGoldOrderDetail, payGoldOrder, payGoldBalance } from '@/api/gold-order.js'
import { getMine } from '@/api/mine.js'
import { payMethods, isWeixin } from '@/utils/orderState.js'

export default {
	components: { navBar },
	data() {
		return {
			orderNo: '',
			stage: 'deposit',
			order: null,
			methods: [],
			methodKey: '',
			balance: 0,
			countdown: '',
			showPwd: false,
			paying: false,
			pwd: '',
			boxIndexes: [1, 2, 3, 4, 5, 6],
			keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'],
			showTransfer: false,
			proofPath: '',
			loading: false,
			isGoldOrder: false,
			left: 15 * 60,
			timer: null
		}
	},
	computed: {
		amount() {
			if (!this.order) return 0
			return this.stage === 'balance' ? this.order.balance : this.order.deposit
		},
		amountText() {
			return Number(this.amount || 0).toFixed(2)
		},
		method() {
			return this.methods.find((m) => m.key === this.methodKey) || {}
		},
		isMockEnv() {
			return this.method.mock === true || isWeixin()
		}
	},
	watch: {
		showPwd(val) {
			if (val) this.pwd = ''
		}
	},
	onLoad(query) {
		this.orderNo = query.orderNo || ''
		this.stage = query.stage === 'balance' ? 'balance' : 'deposit'
		this.load()
	},
	onUnload() {
		if (this.timer) clearInterval(this.timer)
	},
	methods: {
		buildMethods() {
			const weixin = isWeixin()
			this.methods = [
				{ key: 'wechat', name: '微信支付', desc: '使用微信快捷支付', icon: 'icon-weixin2', payStatus: weixin ? 1 : 0, mock: weixin },
				{ key: 'alipay', name: '支付宝支付', desc: '使用支付宝支付', icon: 'icon-zhifubao', payStatus: weixin ? 0 : 1 },
				{ key: 'balance', name: '余额支付', desc: '', icon: 'icon-yuezhifu', payStatus: 1 },
				{ key: 'transfer', name: '大额转账', desc: '对公账户 + 上传凭证', icon: 'icon-yuezhifu1', payStatus: !weixin && Number(this.amount) > 50000 ? 1 : 0, transfer: true }
			]
			const first = this.methods.find((m) => m.payStatus)
			this.methodKey = first ? first.key : ''
		},
		selectMethod(item) {
			if (!item.payStatus) return
			this.methodKey = item.key
		},
		cancel() {
			uni.navigateBack({
				fail: () => uni.reLaunch({ url: '/pages/home/index' })
			})
		},
		async load() {
			let order = await getOrder(this.orderNo)
			if (!order) {
				try {
					const detail = await getGoldOrderDetail(this.orderNo)
					order = {
						orderNo: detail.orderNo,
						title: detail.title,
						image: detail.image,
						gram: detail.gram,
						total: detail.total,
						deposit: detail.deposit,
						balance: detail.tail,
						status: detail.status === 10 ? 'pending_deposit' : 'pending_pickup',
						createdAt: (detail.addTime || Math.floor(Date.now() / 1000)) * 1000,
						payments: []
					}
					this.isGoldOrder = true
				} catch (error) {
					this.isGoldOrder = false
					order = null
				}
			}
			this.order = order
			if (!this.order) return uni.showToast({ title: '订单不存在', icon: 'none' })
			const mine = await getMine()
			this.balance = Number(mine.user.balance || 0)
			this.buildMethods()
			this.startTimer()
		},
		startTimer() {
			if (this.timer) clearInterval(this.timer)
			this.timer = setInterval(() => {
				this.left -= 1
				if (this.left <= 0) {
					clearInterval(this.timer)
					this.countdown = ''
					timeoutOrder(this.orderNo).then(() => this.done())
					return
				}
				const h = String(Math.floor(this.left / 3600)).padStart(2, '0')
				const m = String(Math.floor((this.left % 3600) / 60)).padStart(2, '0')
				const s = String(this.left % 60).padStart(2, '0')
				this.countdown = h + ':' + m + ':' + s
			}, 1000)
		},
		pay() {
			if (this.loading) return
			if (this.methodKey === 'balance') {
				// 余额是否够用以后端为准，这里不再本地预判
				this.pwd = ''
				this.showPwd = true
				return
			}
			if (this.methodKey === 'transfer') {
				this.showTransfer = true
				return
			}
			this.fakePay()
		},
		fakePay() {
			this.loading = true
			setTimeout(async () => {
				await payOrder(this.orderNo, { method: this.methodKey, stage: this.stage })
				this.done()
			}, 900)
		},
		keyClass(i) {
			if (i === 9) return 'is-empty'
			if (i === 11) return 'is-del'
			return ''
		},
		pressKey(i) {
			if (i === 11) {
				this.pwd = this.pwd.slice(0, -1)
				return
			}
			if (i === 9 || this.pwd.length >= 6) return
			this.pwd += this.keys[i]
			if (this.pwd.length === 6) {
				this.payByBalance()
			}
		},
		dotOn(index) {
			return String(this.pwd || '').length >= index
		},
		goForgot() {
			this.showPwd = false
			uni.navigateTo({ url: '/pages/security/pay/index' })
		},
		goPickAddress(paid) {
			// 支付尾款成功后状态变为 30（全款待发货），需要补收货地址
			const code = Number((paid && paid.status) || 0)
			if (code && code !== 30) {
				this.done()
				return
			}
			const no = (paid && paid.orderNo) || this.orderNo
			uni.navigateTo({
				url: `/pages/address/list/index?select=1&pick=gold&orderNo=${no}`
			})
		},
		async payByBalance() {
			if (this.paying) return
			if (!/^\d{6}$/.test(this.pwd)) {
				return uni.showToast({ title: '请输入 6 位支付密码', icon: 'none' })
			}
			this.showPwd = false
			// 金币订单走真实接口：定金走 /gold/order/pay，尾款走 /gold/order/balance/pay
			if (this.isGoldOrder) {
				this.paying = true
				this.loading = true
				let paid = null
				try {
					paid = this.stage === 'balance'
						? await payGoldBalance(this.orderNo, this.pwd)
						: await payGoldOrder({ order_id: this.orderNo, password: this.pwd })
				} catch (error) {
					this.paying = false
					this.loading = false
					return uni.showToast({ title: (error && error.message) || '支付失败', icon: 'none' })
				}
				this.paying = false
				this.loading = false
				// 尾款支付成功后状态变为 30 全款待发货，需要继续选择收货地址
				if (this.stage === 'balance') {
					this.goPickAddress(paid)
					return
				}
				this.done()
				return
			}
			if (!this.order) {
				this.paying = false
				return uni.showToast({ title: '订单信息加载失败，请返回重试', icon: 'none' })
			}
			this.paying = true
			this.loading = true
			const real = uni.getStorageSync('gold_pay_pwd') || '123456'
			if (this.pwd !== real) {
				await failOrder(this.orderNo, { method: 'balance', stage: this.stage, message: '支付密码错误' })
				this.paying = false
				this.loading = false
				return uni.showToast({ title: '支付密码错误', icon: 'none' })
			}
			try {
				await payOrder(this.orderNo, { method: 'balance', stage: this.stage })
			} catch (error) {
				this.paying = false
				this.loading = false
				const msg = (error && error.message) || '支付失败'
				uni.showToast({ title: msg, icon: 'none' })
				if (/登录/.test(msg)) {
					setTimeout(() => uni.reLaunch({ url: '/pages/login/index?redirect=/pages/orders/index' }), 800)
				}
				return
			}
			this.paying = false
			this.done()
		},
		uploadProof() {
			uni.chooseImage({
				count: 1,
				success: (res) => {
					this.proofPath = res.tempFilePaths[0]
				}
			})
		},
		async submitTransfer() {
			if (!this.proofPath) {
				return uni.showToast({ title: '请先上传转账凭证', icon: 'none' })
			}
			this.showTransfer = false
			this.loading = true
			await payOrder(this.orderNo, { method: 'transfer', stage: this.stage })
			this.done()
		},
		async simulateFail() {
			await failOrder(this.orderNo, { method: this.methodKey, stage: this.stage, message: '模拟支付失败' })
			this.done()
		},
		async simulateTimeout() {
			await timeoutOrder(this.orderNo)
			this.done()
		},
		done() {
			this.loading = false
			if (this.timer) clearInterval(this.timer)
			uni.showToast({ title: '支付成功', icon: 'success' })
			setTimeout(() => {
				uni.redirectTo({ url: `/pages/order_detail/index?orderNo=${this.orderNo}` })
			}, 700)
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(220rpx + env(safe-area-inset-bottom));
	background: $gold-cream-50;
}

.pay-price {
	display: flex;
	justify-content: center;
	flex-direction: column;
	align-items: center;
	padding: 56rpx 0 40rpx 0;

	&__label {
		margin-bottom: 16rpx;
		font-size: 24rpx;
		color: $gold-ink-400;
	}

	.price {
		display: flex;
		align-items: flex-end;
		margin-bottom: 20rpx;
		color: $gold-ink-800;
	}

	.unit {
		font-size: 34rpx;
		font-weight: 600;
		line-height: 41rpx;
	}

	.num {
		margin-left: 6rpx;
		font-size: 56rpx;
		font-weight: 700;
	}

	.count-down {
		display: flex;
		align-items: center;
		padding: 10rpx 28rpx;
		border: 2rpx solid $gold-line;
		border-radius: 40rpx;
		background-color: #FFFFFF;
		font-size: 24rpx;
		color: $gold-ink-400;
	}
}

.payment {
	width: 690rpx;
	margin: 0 30rpx;
	border: 2rpx solid $gold-line;
	border-radius: $gold-radius-lg;
	background-color: #FFFFFF;
	overflow: hidden;

	.title {
		padding: 30rpx 0 4rpx 30rpx;
		font-size: 26rpx;
		color: $gold-ink-400;
	}

	.item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 130rpx;
		margin-left: 30rpx;
		padding-right: 30rpx;
		border-bottom: 1rpx solid $gold-line;

		&:last-child {
			border-bottom: none;
		}
	}

	.left {
		display: flex;
		align-items: center;
		flex: 1;
	}

	.left .iconfont {
		margin-right: 28rpx;
		font-size: 50rpx;
		color: #09BB07;
	}

	.left .icon-zhifubao {
		color: #00AAEA;
	}

	.left .icon-yuezhifu {
		color: #FF9900;
	}

	.left .icon-yuezhifu1 {
		color: #EB6623;
	}

	.text {
		flex: 1;
	}

	.name {
		font-size: 30rpx;
		color: $gold-ink-800;
	}

	.info {
		font-size: 22rpx;
		color: $gold-ink-300;
	}

	.info .money {
		color: $gold-500;
	}


}

.radio {
	position: relative;
	width: 36rpx;
	height: 36rpx;
	border: 2rpx solid $gold-line;
	border-radius: 50%;
	background: #FFFFFF;

	&.is-on {
		border-color: $gold-500;

		&::after {
			content: '';
			position: absolute;
			left: 50%;
			top: 50%;
			width: 18rpx;
			height: 18rpx;
			border-radius: 50%;
			background: $gold-500;
			transform: translate(-50%, -50%);
		}
	}
}

.debug {
	display: flex;
	align-items: center;
	margin: 24rpx 30rpx 0;
	font-size: 22rpx;
	color: $gold-ink-300;

	&__label {
		margin-right: 16rpx;
	}

	&__btn {
		margin-right: 20rpx;
		color: $gold-600;
	}
}

.btn {
	position: fixed;
	left: 30rpx;
	right: 30rpx;
	bottom: 30rpx;
	bottom: calc(30rpx + constant(safe-area-inset-bottom));
	bottom: calc(30rpx + env(safe-area-inset-bottom));
	display: flex;
	flex-direction: column;
	align-items: center;
}

.button {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 690rpx;
	height: 88rpx;
	border-radius: 44rpx;
	font-size: 30rpx;
	font-weight: 700;
	color: #3A2A10;
	background: $gold-gradient;

	&.is-disabled {
		opacity: 0.6;
	}
}

.wait-pay {
	padding-top: 20rpx;
	font-size: 24rpx;
	color: $gold-ink-300;
}

.mask {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	z-index: 99;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(0, 0, 0, 0.45);
}

.pwdpage {
	position: fixed;
	left: 0;
	top: 0;
	width: 100%;
	height: 100vh;
	box-sizing: border-box;
	z-index: 120;
	display: flex;
	flex-direction: column;
	background: #FFFFFF;

	&__head {
		position: relative;
		height: 96rpx;
		background: #FFFFFF;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	&__close {
		position: absolute;
		left: 30rpx;
		font-size: 44rpx;
		line-height: 1;
		color: #8C8C8C;
	}

	&__title {
		font-size: 34rpx;
		font-weight: 700;
		color: $gold-ink-800;
	}

	&__body {
		flex: 1;
		padding: 24rpx 32rpx 0;
		background: #FFFFFF;
	}

	&__label {
		display: block;
		text-align: center;
		font-size: 26rpx;
		color: #9A9A9A;
	}

	&__amount {
		margin-top: 14rpx;
		text-align: center;
		font-size: 64rpx;
		font-weight: 700;
		line-height: 1.2;
		color: $gold-ink-800;
	}

	&__sign {
		margin-right: 4rpx;
		font-size: 40rpx;
	}

	&__boxes {
		display: flex;
		justify-content: space-between;
		margin-top: 52rpx;
	}

	&__box {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 96rpx;
		height: 96rpx;
		border: 2rpx solid #E6E4DE;
		border-radius: 8rpx;
		background: #FFFFFF;
	}

	&__dot {
		width: 18rpx;
		height: 18rpx;
		border-radius: 50%;
		background: $gold-ink-800;
	}

	&__forgot {
		margin-top: 28rpx;
		text-align: right;
		font-size: 26rpx;
		color: $gold-ink-500;
	}
}

.keypad {
	display: flex;
	flex-wrap: wrap;
	background: #FFFFFF;
	border-top: 1rpx solid #E6E4DE;

	&__key {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 33.3333%;
		height: 110rpx;
		font-size: 40rpx;
		color: $gold-ink-800;
		background: #FFFFFF;
		border-right: 1rpx solid #EDEBE6;
		border-bottom: 1rpx solid #EDEBE6;
		box-sizing: border-box;

		&:nth-child(3n) {
			border-right: 0;
		}

		&.is-empty {
			background: #F5F4F1;
		}

		&.is-del {
			background: #F5F4F1;
		}
	}

	&__del {
		font-size: 44rpx;
		color: #8C8C8C;
	}
}

.dialog {
	width: 580rpx;
	padding: 40rpx;
	border-radius: $gold-radius-lg;
	background: #FFFFFF;

	&__title {
		display: block;
		font-size: 32rpx;
		font-weight: 700;
		color: $gold-ink-800;
		text-align: center;
	}

	&__input {
		height: 88rpx;
		margin-top: 30rpx;
		padding: 0 24rpx;
		border-radius: $gold-radius;
		background: $gold-cream-50;
		font-size: 32rpx;
		text-align: center;
	}

	&__tip {
		display: block;
		margin-top: 16rpx;
		font-size: 22rpx;
		color: $gold-ink-300;
		text-align: center;
	}

	&__actions {
		display: flex;
		margin-top: 36rpx;
	}

	&__ghost,
	&__primary {
		flex: 1;
		height: 80rpx;
		line-height: 80rpx;
		border-radius: 40rpx;
		text-align: center;
		font-size: 28rpx;
	}

	&__ghost {
		margin-right: 20rpx;
		background: $gold-cream-50;
		color: $gold-ink-500;
	}

	&__primary {
		color: #3A2A10;
		font-weight: 700;
		background: $gold-gradient;
	}
}

.transfer {
	margin-top: 24rpx;

	&__row {
		display: flex;
		justify-content: space-between;
		padding: 10rpx 0;
		font-size: 24rpx;
		color: $gold-ink-500;
	}
}

.upload {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 100rpx;
	margin-top: 20rpx;
	border: 2rpx dashed $gold-400;
	border-radius: $gold-radius;

	&__text {
		font-size: 24rpx;
		color: $gold-600;
	}
}
</style>
