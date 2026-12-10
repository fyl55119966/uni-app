import Vue from 'vue'

// 全局轻提示：success = 深灰卡片 + 白勾 + 文案；text = 深灰卡片 + 多行文案（用于复制类，完整展示不截断）
export const toastState = Vue.observable({
	visible: false,
	mode: 'success',
	text: '',
	timer: null
})

function show(mode, text, duration) {
	if (toastState.timer) clearTimeout(toastState.timer)
	toastState.mode = mode
	toastState.text = text
	toastState.visible = true
	toastState.timer = setTimeout(() => {
		toastState.visible = false
		toastState.timer = null
	}, duration || 1600)
}

export function showSuccess(text, duration) {
	show('success', text, duration)
}

export function showTextToast(text, duration) {
	show('text', text, duration || 1800)
}

export function hideToast() {
	if (toastState.timer) clearTimeout(toastState.timer)
	toastState.timer = null
	toastState.visible = false
}
