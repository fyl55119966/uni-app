<template>
	
	<view class="page-root">
		<nav-bar title="提现" bg="#FFFAF0" color="#1F1F1F" back-icon="/static/icons/ic-back-dark.png" hairline
			hairline-color="#EFE6D3" />
		<scroll-view scroll-y class="page-scroll" :show-scrollbar="false" enhanced>
			<view class="page">
		

		<view class="to" @click="openCards">
			<text class="to__label">提现到</text>
			<text class="to__value" :class="{ 'is-empty': !card }">{{ card ? `${card.bank}（${card.tail}）` : '请设置默认银行卡' }}</text>
			<text class="to__arrow">›</text>
		</view>

		<view class="card card--amount">
			<text class="amount__label">提现金额</text>
			<view class="amount__row">
				<text class="amount__sign">¥</text>
				<input v-model="amount" class="amount__input" type="digit" placeholder="请输入提现金额"
					placeholder-class="amount__ph" />
			</view>
			<view class="amount__hr"></view>
			<view class="amount__meta">
				<text class="amount__balance">可用余额 ¥{{ money(balance) }}</text>
				<text class="amount__all" @click.stop="fillAll">全部提现</text>
			</view>
			<text class="amount__note">单日最高提现金额：¥50000.00　剩余可提额度：¥{{ money(quota) }}</text>
			<text class="amount__note">每日最多提现 3 次，今日剩余 {{ remainCount }} 次</text>
		</view>

		<view class="card card--info">
			<view class="line"><text class="line__label">到账金额</text><text class="line__value">¥{{ money(arrival) }}</text></view>
			<view class="line"><text class="line__label">到账时间</text><text class="line__value">T+1（节假日除外）</text></view>
			<view class="line"><text class="line__label">受理时间</text><text class="line__value">每日 9:00–22:00（法定节假日顺延）</text></view>
			<view class="line line--last"><text class="line__label">服务费</text><text class="line__value">¥{{ money(fee) }}（费率：¥3.00 + 1%）</text></view>
		</view>

		<view class="card card--notice">
			<text class="notice__title">提现须知</text>
			<text v-for="(item, index) in notices" :key="index" class="notice__p">{{ index + 1 }}. {{ item }}</text>
		</view>

		

		

		
	</view>
		</scroll-view>
		<view class="bar">
			<view class="bar__btn" :class="{ 'is-disabled': !canSubmit || submitting }" @click="submit">{{ submitting ? '提交中…' : '提现' }}</view>
			<view class="bar__records" @click="openRecords">
				<image class="bar__ico" src="/static/icons/ic-clock.png" mode="aspectFit" />
				<text class="bar__records-text">查看提现记录</text>
			</view>
		</view>
		<view v-if="tipText" class="tip">
			<text class="tip__text">{{ tipText }}</text>
		</view>
		<view v-if="showPwd" class="mask" @click="showPwd = false">
			<view class="dialog" @click.stop>
				<text class="dialog__title">输入支付密码</text>
				<input v-model="password" class="dialog__input" type="number" maxlength="6" password placeholder="6 位支付密码" />
				<text class="dialog__tip">演示密码 123456</text>
				<view class="dialog__actions">
					<view class="dialog__ghost" @click="showPwd = false">取消</view>
					<view class="dialog__primary" @click="confirm">确认提现</view>
				</view>
			</view>
		</view>
	</view>
	</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getCards } from '@/api/bank.js'
import { applyWithdraw, getWithdrawals, fetchExtractInfo, submitExtractCash } from '@/api/withdraw.js'
import { getWallet } from '@/api/wallet.js'
import { calcArrival, calcWithdrawFee, validateWithdraw } from '@/utils/withdraw.js'

export default {
	components: { navBar },
	data() {
		return {
			amount: '',
			balance: 0,
			card: null,
			todayCount: 0,
			showPwd: false,
			submitting: false,
			password: '',
			tipText: '',
			notices: [
				'提现金额：最低 0.01 元，单笔最高 50000 元；每日累计提现上限 50000 元。',
				'提现次数：每日最多提现 3 次，今日剩余次数以页面展示为准；被驳回的申请不占用次数。',
				'提现时间：提现申请可全天 24 小时提交；平台受理打款时间为每日 9:00–22:00（法定节假日顺延）。',
				'手续费：每笔提现收取固定服务费 3 元 + 提现金额 1%，以提交时的费率说明为准。',
				'到账时效：T+1 到账（节假日顺延，资金非实时到账），实际到账时间以银行清算为准。',
				'提现账户：资金仅可提现至本人实名绑定的银行卡，暂不支持提现至他人账户。',
				'资金说明：提交申请后对应金额将暂时冻结，打款完成即解冻；平台不无故留置、冻结用户资金。'
			]
		}
	},
	computed: {
		fee() {
			if (!Number(this.amount)) return 0
			return calcWithdrawFee(this.amount)
		},
		arrival() {
			return Math.max(0, calcArrival(this.amount || 0))
		},
		remainCount() {
			return Math.max(0, 3 - this.todayCount)
		},
		quota() {
			return Math.max(0, 50000 - Number(this.amount || 0))
		},
		canSubmit() {
			const value = Number(this.amount)
			return value > 0 && value <= this.balance && this.remainCount > 0
		}
	},
	onShow() {
		this.load()
	},
	methods: {
		async load() {
			// 5.1 提现信息：now_money / brokerage_price / commissionCount 都返回账户余额
			let balance = null
			try {
				const info = await fetchExtractInfo()
				const raw = info || {}
				balance = Number(
					raw.now_money !== undefined ? raw.now_money
						: raw.brokerage_price !== undefined ? raw.brokerage_price
							: raw.commissionCount !== undefined ? raw.commissionCount
								: raw.balance !== undefined ? raw.balance : NaN
				)
				if (!Number.isFinite(balance)) balance = null
			} catch (error) {
				// 接口不可用时退回本地钱包，页面仍可展示，提交时再由后端兜底
				console.warn('[withdraw] /extract/bank 失败，回退本地余额：', error && error.message)
			}
			if (balance === null) {
				const wallet = await getWallet()
				balance = wallet.balance
			}
			this.balance = balance
			const cards = getCards()
			this.card = cards.find((c) => c.isDefault) || cards[0] || null
			const list = getWithdrawals()
			const now = new Date()
			this.todayCount = list.filter((w) => {
				const d = new Date(w.createdAt)
				return d.toDateString() === now.toDateString()
			}).length
		},
		money(value) {
			return Number(value || 0).toFixed(2)
		},
		showTip(text) {
			clearTimeout(this._tipTimer)
			this.tipText = text
			this._tipTimer = setTimeout(() => {
				this.tipText = ''
			}, 1800)
		},
		fillAll() {
			this.amount = this.balance ? Number(this.balance).toFixed(2) : ''
		},
		openCards() {
			uni.navigateTo({ url: '/pages/fund/bank/list/index' })
		},
		openRecords() {
			uni.navigateTo({ url: '/pages/fund/wallet/withdraw-records/index' })
		},
		submit() {
			if (!this.card) {
				this.showTip('请先绑定银行卡')
				return
			}
			if (!Number(this.amount)) return uni.showToast({ title: '请输入提现金额', icon: 'none' })
			const check = validateWithdraw({ amount: Number(this.amount), balance: this.balance, todayCount: this.todayCount })
			if (!check.ok) return uni.showToast({ title: check.message, icon: 'none' })
			this.password = ''
			this.showPwd = true
		},
		async confirm() {
			const pwd = uni.getStorageSync('gold_pay_pwd') || '123456'
			if (String(this.password || '') !== pwd) {
				return uni.showToast({ title: '支付密码错误', icon: 'none' })
			}
			if (!this.card.number) {
				this.showPwd = false
				return uni.showToast({ title: '该银行卡信息不完整，请重新添加', icon: 'none' })
			}
			this.submitting = true
			try {
				// 5.2 提现申请：参数沿用 CRMEB 结构
				await submitExtractCash({
					extract_type: 'bank',
					money: Number(this.amount).toFixed(2),
					name: this.card.name,
					cardnum: this.card.number,
					bankname: this.card.bank
				})
			} catch (error) {
				this.submitting = false
				this.showPwd = false
				this.password = ''
				return uni.showToast({ title: (error && error.message) || '提现失败', icon: 'none', duration: 2600 })
			}
			this.submitting = false
			this.showPwd = false
			uni.showToast({ title: '提现申请已提交', icon: 'success' })
			setTimeout(() => {
				this.load()
				this.openRecords()
			}, 700)
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding: 20rpx 26rpx calc(300rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.card {
	margin-top: 20rpx;
	background: #fff;
	border: 1rpx solid #F0ECE1;
	border-radius: 18rpx;
}

.to {
	display: flex;
	align-items: center;
	height: 88rpx;
	margin-top: 20rpx;
	padding: 0 26rpx;
	background: #fff;
	border: 1rpx solid #F0ECE1;
	border-radius: 18rpx;

	&__label {
		font-size: 28rpx;
		color: #4D4841;
	}

	&__value {
		flex: 1;
		margin-left: 20rpx;
		font-size: 26rpx;
		text-align: right;
		color: #2B2B2B;

		&.is-empty {
			color: #B8862B;
		}
	}

	&__arrow {
		margin-left: 8rpx;
		font-size: 26rpx;
		color: #B8862B;
	}
}

.card--amount {
	padding: 26rpx 26rpx 22rpx;
}

.amount {
	&__label {
		font-size: 24rpx;
		color: #8A857D;
	}

	&__row {
		display: flex;
		align-items: center;
		margin-top: 18rpx;
	}

	&__sign {
		font-size: 40rpx;
		font-weight: 600;
		color: #A87820;
	}

	&__input {
		flex: 1;
		height: 64rpx;
		margin-left: 14rpx;
		font-size: 34rpx;
		color: #2B2B2B;
	}

	&__ph {
		font-size: 30rpx;
		color: #B7B2A9;
	}

	&__hr {
		height: 1rpx;
		margin-top: 20rpx;
		background: #EFE7D6;
	}

	&__meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 18rpx;
	}

	&__balance {
		font-size: 24rpx;
		color: #6F6A62;
	}

	&__all {
		font-size: 24rpx;
		color: #B8862B;
	}

	&__note {
		display: block;
		margin-top: 14rpx;
		font-size: 22rpx;
		line-height: 1.5;
		color: #A9A49C;
	}
}

.card--info {
	padding: 0 26rpx;
}

.line {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 68rpx;
	border-bottom: 1rpx solid #F3EFE9;

	&--last {
		border-bottom: 0;
	}

	&__label {
		font-size: 26rpx;
		color: #6F6A62;
	}

	&__value {
		font-size: 26rpx;
		color: #2B2B2B;
	}
}

.card--notice {
	padding: 26rpx;
}

.notice {
	&__title {
		display: block;
		font-size: 30rpx;
		font-weight: 700;
		color: #2B2B2B;
	}

	&__p {
		display: block;
		margin-top: 12rpx;
		font-size: 22rpx;
		line-height: 1.7;
		color: #8A857D;
	}
}

.bar {
	position: fixed;
	left: 0;
	right: 0;
	bottom: 0;
	padding: 16rpx 26rpx calc(14rpx + env(safe-area-inset-bottom));
	background: #fff;
	border-top: 1rpx solid #F0ECE1;

	&__btn {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 88rpx;
		border-radius: 14rpx;
		background: $gold-gradient;
		font-size: 32rpx;
		font-weight: 600;
		color: #352811;

		&.is-disabled {
			background: #EDEBE6;
			color: #B7B3AC;
		}
	}

	&__records {
		display: flex;
		align-items: center;
		justify-content: center;
		height: 64rpx;
	}

	&__ico {
		width: 26rpx;
		height: 26rpx;
		margin-right: 8rpx;
	}

	&__records-text {
		font-size: 24rpx;
		color: #91897F;
	}
}

.tip {
	position: fixed;
	left: 50%;
	top: 50%;
	z-index: 300;
	transform: translate(-50%, -50%);
	min-width: 470rpx;
	box-sizing: border-box;
	padding: 34rpx 40rpx;
	text-align: center;
	background: rgba(0, 0, 0, 0.72);
	border-radius: 16rpx;

	&__text {
		font-size: 30rpx;
		line-height: 1.4;
		color: #fff;
		text-align: center;
		white-space: nowrap;
	}
}

.mask {
	position: fixed;
	inset: 0;
	z-index: 300;
	display: flex;
	align-items: center;
	justify-content: center;
	background: rgba(0, 0, 0, 0.5);
}

.dialog {
	display: flex;
	flex-direction: column;
	width: 600rpx;
	padding: 40rpx 36rpx 32rpx;
	background: #fff;
	border-radius: 24rpx;

	&__title {
		font-size: 32rpx;
		font-weight: 700;
		color: #2B2B2B;
		text-align: center;
	}

	&__input {
		height: 88rpx;
		margin-top: 28rpx;
		padding: 0 24rpx;
		background: #F7F5F0;
		border-radius: 14rpx;
		font-size: 30rpx;
		text-align: center;
	}

	&__tip {
		margin-top: 12rpx;
		font-size: 22rpx;
		color: #A9A49C;
		text-align: center;
	}

	&__actions {
		display: flex;
		margin-top: 32rpx;
	}

	&__ghost,
	&__primary {
		flex: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		height: 84rpx;
		border-radius: 14rpx;
		font-size: 28rpx;
	}

	&__ghost {
		margin-right: 20rpx;
		border: 1rpx solid #EFE7D6;
		color: #6F6A62;
	}

	&__primary {
		background: $gold-gradient;
		color: #352811;
		font-weight: 600;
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
