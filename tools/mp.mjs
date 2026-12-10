// 小程序构建托管：修掉两件反复踩的事——cli.exe 编译完不退出、dist 半成品导致白屏。
// 用法：
//   node tools/mp.mjs                增量编译，等「编译成功」后打印产物时间并退出
//   node tools/mp.mjs --clean        先删 unpackage/dist/dev/mp-weixin，再全量编译
//   node tools/mp.mjs --wait pages/recycle/list/index.js   额外等某个产物文件更新
//   node tools/mp.mjs --tail         打印日志最后 40 行
//   node tools/mp.mjs --stop         结束本脚本起的编译进程
//   node tools/mp.mjs --status       上次编译结果与产物时间
// 环境变量：HBX_CLI（默认 E:\HBuilderX\cli.exe）、MP_WAIT_MS（默认 180000）
import { spawn } from 'node:child_process'
import { openSync, closeSync, readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, renameSync, statSync, readdirSync, cpSync } from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const CLI = process.env.HBX_CLI || 'E:\\HBuilderX\\cli.exe'
const OUT = path.join(ROOT, 'unpackage', 'dist', 'dev', 'mp-weixin')
const LOG = path.join(ROOT, '.scratch', 'mp.log')
const PID = path.join(ROOT, '.scratch', 'mp-build.json')
const WAIT_MS = Number(process.env.MP_WAIT_MS || 180000)
const args = process.argv.slice(2)
const mode = ['--clean', '--tail', '--stop', '--status'].find((f) => args.includes(f)) || '--build'
const waitFile = (() => {
	const i = args.indexOf('--wait')
	return i >= 0 && args[i + 1] ? args[i + 1] : ''
})()

mkdirSync(path.dirname(LOG), { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function alive(pid) {
	if (!pid) return false
	try {
		process.kill(pid, 0)
		return true
	} catch {
		return false
	}
}

function readPid() {
	try {
		return JSON.parse(readFileSync(PID, 'utf8')).pid || 0
	} catch {
		return 0
	}
}

function logText() {
	try {
		return readFileSync(LOG, 'utf8')
	} catch {
		return ''
	}
}

function tail(lines = 40) {
	const all = logText().split(/\r?\n/)
	console.log(all.slice(-lines).filter(Boolean).join('\n') || '（日志为空）')
}

// 产物目录里最新的 mtime：编译成功一定会重写页面 js/wxml，用它兜底判断
function distStamp() {
	let max = 0
	let count = 0
	const walk = (dir) => {
		if (!existsSync(dir)) return
		for (const name of readdirSync(dir)) {
			const p = path.join(dir, name)
			const st = statSync(p)
			if (st.isDirectory()) walk(p)
			else {
				count++
				if (st.mtimeMs > max) max = st.mtimeMs
			}
		}
	}
	walk(OUT)
	return { max, count }
}

function fmt(ms) {
	if (!ms) return '无'
	const d = new Date(ms)
	const p = (n) => String(n).padStart(2, '0')
	return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function kill() {
	const pid = readPid()
	if (!pid || !alive(pid)) {
		console.log('没有记录在案的编译进程')
		return
	}
	spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
	console.log(`已结束编译进程（pid ${pid}）`)
	writeFileSync(PID, JSON.stringify({ pid: 0 }), 'utf8')
}

if (mode === '--tail') {
	tail()
	process.exit(0)
}

if (mode === '--status') {
	const pid = readPid()
	const { max, count } = distStamp()
	console.log(`产物 ${path.relative(ROOT, OUT)}：${count} 个文件，最新 ${fmt(max)}；${pid && alive(pid) ? `编译进程 ${pid} 存活` : '无存活编译进程'}`)
	process.exit(count ? 0 : 1)
}

if (mode === '--stop') {
	kill()
	process.exit(0)
}

if (!existsSync(CLI)) {
	console.error(`找不到 HBuilderX CLI：${CLI}（可用 HBX_CLI 指定）`)
	process.exit(2)
}

function cleanDist() {
	try {
		rmSync(OUT, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
		console.log(`已清空 ${path.relative(ROOT, OUT)}（全量重编）`)
		return
	} catch (error) {
		// 目录被微信开发者工具/旧 watcher 占用时改名让路，编译会重建新目录
		try {
			const bak = `${OUT}.bak-${Date.now()}`
			renameSync(OUT, bak)
			console.log(`目录被占用，已改名为 ${path.relative(ROOT, bak)}（可事后删）`)
			return
		} catch {
			console.log(`清空失败（${error.code || error.message}）：先关闭微信开发者工具里的该项目（或退出工具）再跑 --clean；本次改为增量编译`)
		}
	}
}

if (mode === '--clean') {
	cleanDist()
}

const before = distStamp()
const startedAt = Date.now()
writeFileSync(LOG, '')
const fd = openSync(LOG, 'w')
const child = spawn(CLI, ['launch', 'mp-weixin', '--project', ROOT], {
	detached: true,
	stdio: ['ignore', fd, fd],
	windowsHide: true
})
closeSync(fd)
child.unref()
writeFileSync(PID, JSON.stringify({ pid: child.pid, startedAt: new Date(startedAt).toISOString() }), 'utf8')
console.log(`启动小程序编译（pid ${child.pid}），等待产物…`)

const target = waitFile ? path.join(OUT, waitFile.replace(/^[/\\]+/, '')) : ''
const targetStamp0 = target && existsSync(target) ? statSync(target).mtimeMs : 0

let result = 'timeout'
while (Date.now() - startedAt < WAIT_MS) {
	const text = logText()
	const okAt = text.lastIndexOf('编译成功')
	const failAt = Math.max(text.lastIndexOf('编译失败'), text.lastIndexOf('Module build failed'), text.lastIndexOf('SyntaxError'))
	if (okAt >= 0 && okAt > failAt) {
		result = 'ok'
		break
	}
	if (failAt >= 0) {
		result = 'fail'
		break
	}
	const now = distStamp()
	if (now.max > before.max && now.count > 0 && (!target || (existsSync(target) && statSync(target).mtimeMs > targetStamp0))) {
		result = 'ok'
		break
	}
	await sleep(1000)
}

// 分包静态资源：uni-app 不拷 pages/<pkg>/static，构建后手动同步到产物同名目录
function syncPackageStatic() {
	const pagesDir = path.join(ROOT, 'pages')
	if (!existsSync(pagesDir) || !existsSync(OUT)) return 0
	let copied = 0
	for (const dir of readdirSync(pagesDir, { withFileTypes: true })) {
		if (!dir.isDirectory()) continue
		const from = path.join(pagesDir, dir.name, 'static')
		if (!existsSync(from)) continue
		cpSync(from, path.join(OUT, 'pages', dir.name, 'static'), { recursive: true })
		const stack = [from]
		while (stack.length) {
			const cur = stack.pop()
			for (const e of readdirSync(cur, { withFileTypes: true })) {
				if (e.isDirectory()) stack.push(path.join(cur, e.name))
				else copied++
			}
		}
	}
	return copied
}

if (result === 'ok') {
	const staticCount = syncPackageStatic()
	const { max, count } = distStamp()
	const changed = target && existsSync(target) ? fmt(statSync(target).mtimeMs) : fmt(max)
	console.log(`编译完成：产物 ${count} 个文件，最新 ${fmt(max)}${target ? `；${waitFile} ${changed}` : ''}${staticCount ? `；分包静态资源 ${staticCount} 个` : ''}`)
	if (!alive(readPid())) writeFileSync(PID, JSON.stringify({ pid: 0 }), 'utf8')
	process.exit(0)
}

console.error(`编译${result === 'fail' ? '失败' : '超时'}，日志尾部：`)
tail(40)
process.exit(1)
