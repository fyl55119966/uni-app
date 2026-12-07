// 统一截图工具：一条命令完成「打开页面 → 可选点击 → 截图 → 断言样式 → 报告 hash」
// 用法：
//   node tools/shot.mjs --route /pages/mine/index --out .scratch/mine.png
//   node tools/shot.mjs --route /pages/recycle/apply/index --seed logged --click .row --out .scratch/picker.png
//   node tools/shot.mjs --route /pages/fans/index --assert ".nav|position|fixed" --assert ".tabs__line|height|6px"
//   node tools/shot.mjs --route /pages/coins/index --bbox ".chart-head__time" --text ".chart-head__time" --eval "document.querySelectorAll('canvas').length"
// 选项：--route 页面路径（#/ 后的部分）  --out 输出文件  --seed logged|guest|none（默认 logged）
//       --click 选择器（可重复）  --assert "选择器|属性|期望值"（可重复）  --width 视口宽（默认 375）  --full 整页
//       --wait 加载后额外等待毫秒（默认 1200）  --net 打印 /api/ 请求与状态
//       --offline 把所有 /api/ 请求打回 500（页面走本地回退，不触发登录跳转），用于离线截 UI
//       --stub-file "<url glob>=<json 文件>" 把文件内容当作该接口的 data 返回（可重复），用于按真实结构截 UI
//       --bbox 选择器（可重复）打印位置/尺寸/字号/颜色  --text 选择器（可重复）打印文本
//       --eval 在页面里执行的 JS（可重复）打印返回值 JSON；写 `@脚本.js` 则从文件读取（绕开 PowerShell 引号）
// 查页面状态优先用 --eval/--bbox/--text，不要再往 .scratch 里新建一次性脚本。
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const require = createRequire(import.meta.url)
const CANDIDATES = [
	'E:/npm-global/node_modules/@playwright/cli/node_modules/playwright-core',
	'playwright-core'
]
let chromium
for (const id of CANDIDATES) {
	try {
		chromium = require(id).chromium
		break
	} catch {}
}
if (!chromium) {
	console.error('找不到 playwright-core，请先安装或用 npm i -D playwright-core')
	process.exit(2)
}

const argv = process.argv.slice(2)
const opt = {
	route: '',
	out: '',
	seed: 'logged',
	clicks: [],
	asserts: [],
	boxes: [],
	texts: [],
	evals: [],
	width: 375,
	wait: 1200,
	full: false,
	net: false,
	stubs: []
}
for (let i = 0; i < argv.length; i++) {
	const a = argv[i]
	if (a === '--route') opt.route = argv[++i]
	else if (a === '--out') opt.out = argv[++i]
	else if (a === '--seed') opt.seed = argv[++i]
	else if (a === '--click') opt.clicks.push(argv[++i])
	else if (a === '--assert') opt.asserts.push(argv[++i])
	else if (a === '--bbox') opt.boxes.push(argv[++i])
	else if (a === '--text') opt.texts.push(argv[++i])
	else if (a === '--eval') opt.evals.push(argv[++i])
	else if (a === '--width') opt.width = Number(argv[++i])
	else if (a === '--wait') opt.wait = Number(argv[++i])
	else if (a === '--full') opt.full = true
	else if (a === '--net') opt.net = true
	else if (a === '--offline') opt.offline = true
	else if (a === '--stub-file') opt.stubs.push(argv[++i])
	else if (a === '--help' || a === '-h') {
		console.log('用法见文件头部注释')
		process.exit(0)
	}
}

if (!opt.route) {
	console.error('缺少 --route，例如 --route /pages/mine/index')
	process.exit(2)
}
const out = opt.out || `.scratch/shot-${Date.now()}.png`
const base = process.env.SHOT_BASE || 'http://localhost:8080'

const browser = await chromium.launch({
	executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
	headless: true
})
const page = await browser.newPage({
	viewport: { width: opt.width, height: 812 },
	deviceScaleFactor: 2
})
const pageErrors = []
page.on('pageerror', (e) => pageErrors.push(e.message))
const netLog = []
if (opt.net) {
	page.on('response', (res) => {
		const url = res.url()
		if (url.includes('/api/')) netLog.push(`${res.request().method()} ${res.status()} ${url.replace(base, '')}`)
	})
}

for (const item of opt.stubs) {
	const idx = item.indexOf('=')
	const pattern = item.slice(0, idx).trim()
	const file = item.slice(idx + 1).trim()
	const payload = JSON.parse(await readFile(file, 'utf8'))
	await page.route(pattern, (route) =>
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify({ status: 200, msg: 'ok', data: payload })
		})
	)
}

if (opt.offline) {
	await page.route('**/api/**', (route) =>
		route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ status: 500, msg: 'offline' }) })
	)
}

await page.goto(base + '/', { waitUntil: 'networkidle' })
await page.evaluate((seed) => {
	localStorage.clear()
	if (seed === 'logged' || seed === 'guest') {
		// uni-app H5 的 getStorageSync 读的是带 {type,data} 包装的值，裸字符串会被当成空
		const token = seed === 'logged' ? 'mock-shot' : ''
		localStorage.setItem('gold_token', JSON.stringify({ type: 'string', data: token }))
		localStorage.setItem('gold_user', JSON.stringify({
			type: 'object',
			data: {
				token,
				phone: '13800000000',
				nickname: '用户3002',
				memberNo: 'M2611073017816310',
				avatar: '/static/images/gold/avatar.png'
			}
		}))
	}
	if (seed === 'guest') localStorage.removeItem('gold_token')
}, opt.seed)

const url = base + '/#' + (opt.route.startsWith('/') ? opt.route : '/' + opt.route)
await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(opt.wait)

for (const sel of opt.clicks) {
	await page.click(sel)
	await page.waitForTimeout(500)
}

// 页面状态探针：文本 / 位置尺寸 / 任意 JS，替代一次性 .scratch 脚本
for (const sel of opt.texts) {
	const text = await page.evaluate((s) => {
		const el = document.querySelector(s)
		return el ? (el.innerText || el.textContent || '').trim() : '__missing__'
	}, sel)
	console.log(`text ${sel} → ${text === '__missing__' ? '元素不存在' : JSON.stringify(text)}`)
}
for (const sel of opt.boxes) {
	const box = await page.evaluate((s) => {
		const el = document.querySelector(s)
		if (!el) return '__missing__'
		const r = el.getBoundingClientRect()
		const cs = getComputedStyle(el)
		const round = (n) => Math.round(n * 10) / 10
		return {
			x: round(r.x),
			y: round(r.y),
			w: round(r.width),
			h: round(r.height),
			fontSize: cs.fontSize,
			color: cs.color,
			display: cs.display,
			text: (el.innerText || '').trim().slice(0, 30)
		}
	}, sel)
	console.log(`bbox ${sel} → ${box === '__missing__' ? '元素不存在' : JSON.stringify(box)}`)
}
for (let code of opt.evals) {
	if (code.startsWith('@')) {
		try {
			code = await readFile(code.slice(1), 'utf8')
		} catch (e) {
			console.log(`eval ${code} → ERROR: 读取失败 ${e.message}`)
			continue
		}
	}
	const shown = code.length > 60 ? code.slice(0, 60) + '…' : code
	const value = await page.evaluate(async (src) => {
		try {
			const out = await (0, eval)(src)
			return JSON.stringify(out)
		} catch (e) {
			return 'ERROR: ' + (e && e.message)
		}
	}, code)
	console.log(`eval ${shown} → ${value}`)
}

// 编译失败遮罩 / 运行时报错
const bodyText = await page.evaluate(() => document.body.innerText || '')
const compileFailed = /Failed to compile/i.test(bodyText)
if (compileFailed) {
	console.error('页面编译失败（出现 "Failed to compile"），先跑 node tools/compile-check.mjs')
	await page.screenshot({ path: out })
	await browser.close()
	process.exit(1)
}

const failures = []
for (const rule of opt.asserts) {
	const [sel, prop, want] = rule.split('|')
	const got = await page.evaluate(([s, p]) => {
		const el = document.querySelector(s)
		if (!el) return '__missing__'
		return getComputedStyle(el)[p]
	}, [sel, prop])
	if (got === '__missing__') failures.push(`${sel}: 元素不存在`)
	else if (String(got).replace(/\s+/g, '') !== String(want).replace(/\s+/g, '')) {
		failures.push(`${sel} ${prop}: 期望 ${want}，实际 ${got}`)
	}
}

await page.screenshot({ path: out, fullPage: opt.full })
if (opt.net) {
	console.log(`api 请求 ${netLog.length} 条：`)
	for (const line of netLog) console.log('  ' + line)
}
await browser.close()

const buf = await readFile(out)
const hash = createHash('sha256').update(buf).digest('hex').slice(0, 12)
console.log(`saved ${out} (sha ${hash})`)

if (pageErrors.length) {
	console.error('页面报错：')
	for (const e of pageErrors.slice(0, 5)) console.error('  - ' + e)
}
if (failures.length) {
	console.error('样式断言失败：')
	for (const f of failures) console.error('  - ' + f)
	process.exit(1)
}
if (pageErrors.length) process.exit(1)
