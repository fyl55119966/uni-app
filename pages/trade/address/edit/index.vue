<template>
	<view class="page-root">
		<nav-bar :title="form.id ? '编辑收货地址' : '新增收货地址'" bg="#FFFAF0" color="#1F1F1F"
		back-icon="/static/icons/ic-back-dark.png" hairline hairline-color="#EFE6D3" :fixed="false" />
		<scroll-view scroll-y enhanced :show-scrollbar="false" class="page-scroll">
			<view class="page">
	

	<view class="card">
		<view class="row">
			<text class="row__label">收货人</text>
			<input v-model="form.name" class="row__input" placeholder="请输入收货人姓名" placeholder-class="row__ph" />
		</view>
		<view class="row">
			<text class="row__label">手机号</text>
			<input v-model="form.phone" class="row__input" type="number" maxlength="11" placeholder="请输入手机号"
				placeholder-class="row__ph" />
		</view>
		<view class="row">
			<text class="row__label">所在地区</text>
			<input v-model="form.region" class="row__input" placeholder="省 / 市 / 区" placeholder-class="row__ph" />
		</view>
		<view class="row row--area">
			<text class="row__label">详细地址</text>
			<textarea v-model="form.detail" class="row__area" placeholder="街道、楼栋、门牌号" placeholder-class="row__ph"
				maxlength="120" auto-height />
		</view>
		<view class="row row--switch">
			<text class="row__label">设为默认地址</text>
			<switch class="row__switch" :checked="form.isDefault" color="#C8A24A"
				@change="form.isDefault = $event.detail.value" />
		</view>
	</view>

	<text class="tip">请填写真实有效的收货信息，订单提交后将按此地址安排提货或配送。</text>

	<view class="save" @click="save">保存地址</view>
</view>
		</scroll-view>
	</view>
</template>

<script>
import navBar from '@/components/nav-bar/index.vue'
import { getAddresses, saveAddress, removeAddress } from '@/api/address.js'

export default {
	components: { navBar },
	data() {
		return {
			form: { id: '', name: '', phone: '', region: '', detail: '', isDefault: false }
		}
	},
	onLoad(query) {
		if (query.id) {
			const found = getAddresses().find((item) => item.id === query.id)
			if (found) this.form = { ...found }
		}
	},
	methods: {
		save() {
			if (!this.form.name) return uni.showToast({ title: '请输入收货人', icon: 'none' })
			if (!/^1\d{10}$/.test(this.form.phone)) return uni.showToast({ title: '请输入正确手机号', icon: 'none' })
			if (!this.form.region || !this.form.detail) return uni.showToast({ title: '请填写完整地址', icon: 'none' })
			saveAddress({ ...this.form })
			uni.showToast({ title: '已保存', icon: 'success' })
			setTimeout(() => uni.navigateBack(), 500)
		},
		remove() {
			uni.showModal({
				title: '删除地址',
				content: '删除后不可恢复，确认删除？',
				success: (res) => {
					if (!res.confirm) return
					removeAddress(this.form.id)
					uni.navigateBack()
				}
			})
		}
	}
}
</script>

<style lang="scss" scoped>
.page {
	min-height: 100vh;
	padding-bottom: calc(48rpx + env(safe-area-inset-bottom));
	background: #F6F5F2;
}

.card {
	margin: 24rpx 26rpx 0;
	padding: 0 28rpx;
	background: #fff;
	border: 1rpx solid #F0ECE1;
	border-radius: 15rpx;
	overflow: hidden;
}

.row {
	display: flex;
	align-items: center;
	height: 108rpx;
	border-bottom: 1rpx solid #F3EFE9;

	&:last-child {
		border-bottom: 0;
	}

	&--area {
		align-items: flex-start;
		height: auto;
		padding: 28rpx 0;
	}

	&--switch {
		border-bottom: 0;
	}

	&__label {
		flex: none;
		width: 200rpx;
		font-size: 28rpx;
		color: #4D4841;
	}

	&__input {
		flex: 1;
		min-width: 0;
		font-size: 28rpx;
		color: #2B2B2B;
	}

	&__area {
		flex: 1;
		min-width: 0;
		min-height: 96rpx;
		font-size: 28rpx;
		line-height: 40rpx;
		color: #2B2B2B;
	}

	&__ph {
		font-size: 28rpx;
		color: #A9A49C;
	}

	&__switch {
		margin-left: auto;
		transform: scale(0.82);
		transform-origin: right center;
	}
}

.tip {
	display: block;
	margin: 20rpx 30rpx 0;
	font-size: 22rpx;
	line-height: 32rpx;
	color: #8A857D;
}

.save {
	margin: 24rpx 26rpx 0;
	height: 88rpx;
	line-height: 88rpx;
	text-align: center;
	border-radius: 15rpx;
	font-size: 32rpx;
	color: #352811;
	background: $gold-gradient;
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
