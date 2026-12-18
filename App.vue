<script>
	export default {
		globalData: {
			statusBarHeight: 0,
			windowHeight: 0
		},
		onLaunch() {
			const info = uni.getSystemInfoSync()
			this.globalData.statusBarHeight = info.statusBarHeight || 0
			this.globalData.windowHeight = info.windowHeight || 0
		}
	}
</script>

<style lang="scss">
	page {
		background: $gold-cream-50;
		font-family: 'PingFang SC', 'Helvetica Neue', Helvetica, sans-serif;
		color: $gold-ink-800;
		scrollbar-width: none;
		-ms-overflow-style: none;
	}

	/* 隐藏页面和滚动容器右侧滚动条，不影响正常滚动 */
	::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
		color: transparent;
	}

	page::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	view,
	text,
	image {
		box-sizing: border-box;
	}

	/* CRMEB 遗留页面使用的全局布局类 */
	.acea-row {
		display: flex;
		align-items: center;
	}

	.row-between-wrapper {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.row-center-wrapper {
		display: flex;
		align-items: center;
		justify-content: center;
	}
</style>
