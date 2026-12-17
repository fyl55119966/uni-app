<template>
	<view class="gold-price" :class="[variantClass, { 'is-flash': state.flashing, 'is-tick': state.pricePulse }]">
		<text class="gold-price__sign" :style="{ color: color }">¥</text>
		<text class="gold-price__value" :style="{ color: color }">{{ text }}</text>
		<text v-if="showUnit" class="gold-price__unit" :style="{ color: color }">/g</text>
	</view>
</template>

<script>
export default {
	name: 'GoldPrice',
	props: {
		state: {
			type: Object,
			required: true
		},
		variant: {
			type: String,
			default: 'top'
		}
	},
	computed: {
		text() {
			return (this.state && this.state.priceText) || '0.00'
		},
		color() {
			return (this.state && this.state.priceColor) || '#34342A'
		},
		showUnit() {
			return this.variant !== 'head'
		},
		variantClass() {
			return `gold-price--${this.variant || 'top'}`
		}
	}
}
</script>

<style lang="scss" scoped>
.gold-price {
	display: flex;
	align-items: center;
	white-space: nowrap;
	font-variant-numeric: tabular-nums;

	&__value {
		font-variant-numeric: tabular-nums;
	}

	&--top,
	&--top-shop {
		position: absolute;
		left: 28rpx;
		bottom: 5rpx;
		height: 62rpx;
		padding: 0 18rpx;
		background: #FFF9E9;
		border-radius: 5rpx;
		font-family: "PingFang SC", "Helvetica Neue", Arial, sans-serif;

		.gold-price__sign {
			margin-right: 2rpx;
			font-family: "PingFang SC", "Helvetica Neue", Arial, sans-serif;
			font-size: 28rpx;
			font-weight: 400;
			line-height: 1;
		}

		.gold-price__value {
			font-family: "PingFang SC", "Helvetica Neue", Arial, sans-serif;
			font-size: 36rpx;
			font-weight: 600;
			line-height: 1;
		}

		.gold-price__unit {
			margin-left: 2rpx;
			font-family: "PingFang SC", "Helvetica Neue", Arial, sans-serif;
			font-size: 30rpx;
			font-weight: 400;
			line-height: 1;
		}

		&.is-flash {
			animation: gold-price-flash 700ms ease-out;
		}
	}

	&--top-shop {
		background: #F7F7F7;

		&.is-flash {
			animation: none;
		}
	}

	&--head {
		align-items: baseline;

		.gold-price__sign,
		.gold-price__value {
			font-size: 34rpx;
			font-weight: 700;
			line-height: 1;
		}
	}

	&--subhead {
		align-items: baseline;

		.gold-price__sign {
			font-size: 32rpx;
			font-weight: 700;
			line-height: 1;
		}

		.gold-price__value {
			font-size: 32rpx;
			font-weight: 700;
			line-height: 1;
		}

		.gold-price__unit {
			margin-left: 2rpx;
			font-size: 24rpx;
			line-height: 1;
		}
	}

	&.is-tick .gold-price__value {
		animation: gold-price-pulse 0.28s ease-out;
	}
}

@keyframes gold-price-flash {
	0% {
		background: #FFE4A6;
	}

	100% {
		background: #FFF9E9;
	}
}

@keyframes gold-price-pulse {
	0% { transform: scale(1); }
	40% { transform: scale(1.01); }
	100% { transform: scale(1); }
}
</style>
