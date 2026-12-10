<template>
	<view class="page">
		<nav-bar
			title="全国运营中心"
			bg="#FFFAF0"
			back-icon="/static/icons/ic-back-dark.png"
			hairline
			hairline-color="#EADFCA"
		/>
		<view class="list">
			<view class="card">
				<view
					v-for="(item, index) in centers"
					:key="index"
					class="row"
					hover-class="row--hover"
					:hover-stay-time="80"
					@tap="onCall(item)"
				>
					<view class="row__logo">
						<image class="row__img" :src="item.image || defaultLogo" mode="aspectFit" />
					</view>
					<view class="row__body">
						<text class="row__name">{{ item.name }}</text>
						<text class="row__contact">{{ item.manager }}</text>
						<text class="row__addr">{{ item.address }}</text>
					</view>
				</view>
				<view v-if="!loading && !centers.length" class="empty">暂无运营中心</view>
			</view>
		</view>

		<!-- 拨号确认（自绘，样式对齐微信原生拨号弹层） -->
		<view v-if="callSheet" class="call">
			<view class="call__mask" @tap="closeCall" />
			<view class="call__panel">
				<view class="call__title">{{ callDisplay }}</view>
				<view class="call__item" hover-class="call__item--hover" @tap.stop="confirmCall">呼叫</view>
				<view class="call__gap" />
				<view class="call__item" hover-class="call__item--hover" @tap.stop="closeCall">取消</view>
			</view>
		</view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getOperationCenters } from '@/api/home.js'

export default {
	components: { navBar },
	data() {
		return {
			centers: [],
			loading: true,
			defaultLogo: '/static/images/gold/logo.png',
			callSheet: false,
			callPhone: '',
			callDisplay: '',
			calling: false
		}
	},
	onShow() {
		// 从系统拨号/其它页面返回时兜底：弹层不应保留
		this.callSheet = false
		this.calling = false
	},
	async onLoad() {
		try {
			this.centers = await getOperationCenters()
		} catch (e) {
			this.centers = []
		} finally {
			this.loading = false
		}
	},
	methods: {
		// 点击整行：唤起系统「呼叫/取消」弹窗直接拨号（没有号码时提示）
		onCall(item) {
			const raw = (item && (item.phone || item.manager)) || ''
			const phone = String(raw).replace(/\D/g, '')
			if (phone.length < 6) {
				uni.showToast({ title: '暂无联系电话', icon: 'none' })
				return
			}
			this.callPhone = phone
			this.callDisplay = this.formatPhone(phone)
			this.callSheet = true
		},
		// 18537166196 -> 185-3716-6196；4000061661 -> 400-006-1661
		formatPhone(num) {
			if (num.length === 11) return num.replace(/(\d{3})(\d{4})(\d{4})/, '$1-$2-$3')
			if (num.length === 10) return num.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3')
			return num
		},
		confirmCall() {
			const phone = this.callPhone
			if (!phone || this.calling) return
			this.calling = true
			// 先让「关闭弹层」渲染完成，再调起系统拨号；否则页面快照可能仍是弹层开着的旧画面
			this.callSheet = false
			this.$nextTick(() => {
				setTimeout(() => {
					uni.makePhoneCall({
						phoneNumber: phone,
						complete: () => {
							this.calling = false
							this.callSheet = false
						}
					})
				}, 80)
			})
		},
		closeCall() {
			this.callSheet = false
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: 40rpx;
	// 导航下方保留一段米色过渡到灰底，和参考图一致
	background: linear-gradient(180deg, #FAF7F0 0%, #F6F5F2 360rpx);
}

.list {
	padding: 46rpx 24rpx 0;
}

.card {
	overflow: hidden;
	background: #FFFFFF;
	border: 1rpx solid #ECE5D8;
	border-radius: 16rpx;
}

.row {
	position: relative;
	display: flex;
	align-items: center;
	padding: 40rpx 30rpx;

	// 行分隔线：从名称左侧开始，右侧留出卡片内边距
	& + &::before {
		content: '';
		position: absolute;
		left: 30rpx;
		right: 30rpx;
		top: 0;
		height: 1rpx;
		background: #EDEDED;
	}

	&__logo {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 130rpx;
		height: 130rpx;
		background: #FFFFFF;
		border: 1rpx solid #DDAC2D;
		border-radius: 50%;
	}

	&__img {
		width: 126rpx;
		height: 126rpx;
		border-radius: 50%;
	}

	&--hover {
		background: #FBF8F2;
	}

	&__body {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		margin-left: 20rpx;
	}

	&__name {
		font-size: 34rpx;
		font-weight: 700;
		color: #1F1F1F;
		line-height: 46rpx;
	}

	&__contact {
		margin-top: 10rpx;
		font-size: 24rpx;
		color: #6F6F6F;
		line-height: 34rpx;
	}

	&__addr {
		margin-top: 6rpx;
		font-size: 24rpx;
		color: #6F6F6F;
		line-height: 34rpx;
	}
}

.call {
	position: fixed;
	left: 0;
	right: 0;
	top: 0;
	bottom: 0;
	z-index: 400;

	&__mask {
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.5);
		animation: call-fade 0.18s ease-out;
	}

	&__panel {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		overflow: hidden;
		padding-bottom: env(safe-area-inset-bottom);
		background: #FFFFFF;
		border-radius: 20rpx 20rpx 0 0;
		animation: call-up 0.22s ease-out;
	}

	&__title {
		padding: 34rpx 40rpx;
		text-align: center;
		font-size: 26rpx;
		color: #8A8A8A;
	}

	&__item {
		height: 118rpx;
		display: flex;
		align-items: center;
		justify-content: center;
		border-top: 1rpx solid #ECECEC;
		font-size: 36rpx;
		font-weight: 400;
		color: #1A1A1A;
		background: #FFFFFF;

		&--hover {
			background: #F3F3F3;
		}
	}

	&__gap {
		height: 16rpx;
		background: #F7F7F7;
	}
}

@keyframes call-fade {
	from { opacity: 0; }
	to { opacity: 1; }
}

@keyframes call-up {
	from { transform: translateY(100%); }
	to { transform: translateY(0); }
}

.empty {
	padding: 80rpx 0;
	text-align: center;
	font-size: 26rpx;
	color: #8A8A8A;
}
</style>
