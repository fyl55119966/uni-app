// 小程序端截图/探针：连微信开发者工具自动化端口，真机渲染什么样就截什么样（H5 截图替代不了这个）
// 前置：微信开发者工具已打开本项目（模拟器在跑）；首次运行会自动拉起自动化端口。
// 用法：
//   node tools/mp-shot.mjs --route /pages/recycle/detail/index?orderNo=xxx --out .scratch/mp/detail.png
//   node tools/mp-shot.mjs --route /pages/recycle/list/index --wait 2500 --text ".card__status"
//   node tools/mp-shot.mjs --route /pages/coins/index --click ".buy" --wait-for ".sheet" --out .scratch/mp/sheet.png
// 选项：
//   --route   页面路径（可带 query）
//   --out     输出 png，默认 .scratch/mp/<time>.png
//   --wait    页面加载后额外等待毫秒（默认 1500）
//   --click   选择器（可重复，一个值里用 `,` 串成序列）
//   --text    选择器（可重复）打印文本
//   --bbox    选择器（可重复）打印位置/尺寸
//   --full    整页截图（滚动拼图，默认只截当前屏）
//   --port    自动化端口，默认 9420
//   --project 小程序产物目录，默认 unpackage/dist/dev/mp-weixin
import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

const require = createRequire(import.meta.url)
let automator
try {
	automator = require('miniprogram-automator')
} catch {
	console.error('缺少 miniprogram-automator，请先 npm i -D miniprogram-automator')
	process.exit(2)
}

const CLI = 'D:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat'
const argv = process.argv.slice(2)
const opt = {
	route: '',
	out: '',
	wait: 1500,
	clicks: [],
	texts: [],
	boxes: [],
	full: false,
	port: 9420,
	project: 'unpackage/dist/dev/mp-weixin'
}
for (let i = 0; i < argv.length; i++) {
	const a = argv[i]
	if (a === '--route') opt.route = argv[++i]
	else if (a === '--out') opt.out = argv[++i]
	else if (a === '--wait') opt.wait = Number(argv[++i])
	else if (a === '--click') {
		for (const s of String(argv[++i]).split(',')) if (s.trim()) opt.clicks.push(s.trim())
	} else if (a === '--text') opt.texts.push(argv[++i])
	else if (a === '--bbox') opt.boxes.push(argv[++i])
	else if (a === '--full') opt.full = true
	else if (a === '--port') opt.port = Number(argv[++i])
	else if (a === '--project') opt.project = argv[++i]
	else if (a === '--help' || a === '-h') {
		console.log('用法见文件头部注释')
		process.exit(0)
	}
}
if (!opt.route) {
	console.error('缺少 --route，例如 --route /pages/recycle/detail/index?orderNo=xxx')
	process.exit(2)
}
const out = opt.out || `.scratch/mp/${Date.now()}.png`
mkdirSync(path.dirname(out), { recursive: true })

// 先尝试连已有自动化端口；连不上再用 `cli auto` 拉起（不能直接 spawn .bat，Node 需要 cmd.exe 包一层）
let miniProgram
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
try {
	miniProgram = await automator.connect({ wsEndpoint: `ws://127.0.0.1:${opt.port}` })
} catch {}
if (!miniProgram) {
	const { spawn } = await import('node:child_process')
	const child = spawn(
		'cmd.exe',
		['/c', CLI, 'auto', '--project', path.resolve(opt.project), '--auto-port', String(opt.port)],
		{ detached: true, stdio: 'ignore' }
	)
	child.unref()
	for (let i = 0; i < 30 && !miniProgram; i++) {
		await sleep(2000)
		try {
			miniProgram = await automator.connect({ wsEndpoint: `ws://127.0.0.1:${opt.port}` })
		} catch {}
	}
}
if (!miniProgram) {
	console.error('自动化端口未就绪：请确认开发者工具已登录并打开本项目，或手动执行：')
	console.error(`  cli.bat auto --project ${path.resolve(opt.project)} --auto-port ${opt.port}`)
	process.exit(2)
}

let page
for (let attempt = 0; attempt < 3 && !page; attempt++) {
	try {
		await sleep(attempt ? 2000 : 3000)
		page = await miniProgram.reLaunch(opt.route.startsWith('/') ? opt.route : '/' + opt.route)
	} catch (e) {
		if (attempt === 2) {
			console.error(`打开页面失败：${e.message}`)
			process.exit(1)
		}
	}
}
await page.waitFor(opt.wait)

for (const sel of opt.clicks) {
	const el = await page.$(sel)
	if (!el) {
		console.error(`找不到可点击元素：${sel}`)
		process.exit(1)
	}
	await el.tap()
	await page.waitFor(500)
}
if (opt.full) await page.waitFor(300)

for (const sel of opt.texts) {
	const el = await page.$(sel)
	console.log(`text ${sel} → ${el ? JSON.stringify((await el.text()).trim()) : '元素不存在'}`)
}
for (const sel of opt.boxes) {
	const el = await page.$(sel)
	if (!el) {
		console.log(`bbox ${sel} → 元素不存在`)
		continue
	}
	const size = await el.size()
	const offset = await el.offset()
	console.log(`bbox ${sel} → ${JSON.stringify({ x: offset.left, y: offset.top, w: size.width, h: size.height })}`)
}

await miniProgram.screenshot({ path: out })
const hash = createHash('sha256').update(await readFile(out)).digest('hex').slice(0, 12)
console.log(`saved ${out} (sha ${hash})`)
console.log('注意：自动化会占用开发者工具；用完可直接关掉它启动的实例。')
process.exit(0)
