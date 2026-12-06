// 商品详情 → 确认订单：传递「后端试算结果」，避免确认单再请求一次
let quote = null

export function setQuote(value) {
	quote = value || null
}

export function takeQuote() {
	const value = quote
	quote = null
	return value
}

export function peekQuote() {
	return quote
}
