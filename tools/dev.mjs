// H5 开发服务器托管：起一次、等端口、tail 日志，避免每次盲等和手动杀进程。
// 用法：
//   node tools/dev.mjs            启动（已启动则直接复用），就绪后打印 URL 并退出
//   node tools/dev.mjs --restart  杀掉旧的再起
//   node tools/dev.mjs --stop     停止
//   node tools/dev.mjs --status   查状态
//   node tools/dev.mjs --tail     打印日志最后 40 行
// 环境变量：DEV_PORT（默认 8080）、HBX_CLI（默认 E:\HBuilderX\cli.exe）
import { spawn } from 'node:child_process'
import { openSync, closeSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const CLI = process.env.HBX_CLI || 'E:\\HBuilderX\\cli.exe'
const PORT = Number(process.env.DEV_PORT || 8080)
const LOG = path.join(ROOT, '.scratch', 'h5-dev.log')
const PID = path.join(ROOT, '.scratch', 'h5-dev.json')
const WAIT_MS = Number(process.env.DEV_WAIT_MS || 120000)
const args = process.argv.slice(2)
const mode = ['--restart', '--stop', '--status', '--tail'].find((flag) => args.includes(flag)) || '--start'

mkdirSync(path.dirname(LOG), { recursive: true })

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

function ping() {
	return new Promise((resolve) => {
		const req = http.get({ host: '127.0.0.1', port: PORT, path: '/', timeout: 3000 }, (res) => {
			res.resume()
			resolve(res.statusCode || 0)
		})
		req.on('error', () => resolve(0))
		req.on('timeout', () => {
			req.destroy()
			resolve(0)
		})
	})
}

function tail(lines = 40) {
	if (!existsSync(LOG)) {
		console.log(`（没有日志：${path.relative(ROOT, LOG)}）`)
		return
	}
	const all = readFileSync(LOG, 'utf8').split(/\r?\n/)
	console.log(all.slice(-lines).filter(Boolean).join('\n'))
}

function kill() {
	const pid = readPid()
	if (!pid || !alive(pid)) {
		console.log('没有记录在案的开发服务器进程')
		return
	}
	spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
	console.log(`已结束开发服务器（pid ${pid}，含子进程）`)
	writeFileSync(PID, JSON.stringify({ pid: 0 }), 'utf8')
}

if (mode === '--tail') {
	tail()
	process.exit(0)
}

if (mode === '--status') {
	const code = await ping()
	const pid = readPid()
	console.log(`端口 :${PORT} ${code ? `在线（HTTP ${code}）` : '离线'}；记录进程 ${pid || '无'}${pid && alive(pid) ? '（存活）' : ''}`)
	process.exit(code ? 0 : 1)
}

if (mode === '--stop') {
	kill()
	process.exit(0)
}

if (mode === '--restart') kill()

const running = await ping()
if (running && mode !== '--restart') {
	console.log(`:${PORT} 已在线（HTTP ${running}），复用现有进程；要重启用 --restart`)
	process.exit(0)
}

if (!existsSync(CLI)) {
	console.error(`找不到 HBuilderX CLI：${CLI}（可用 HBX_CLI 指定）`)
	process.exit(2)
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function logText() {
	try {
		return readFileSync(LOG, 'utf8')
	} catch {
		return ''
	}
}

async function launchWeb() {
	writeFileSync(LOG, '')
	const fd = openSync(LOG, 'w')
	const child = spawn(CLI, ['launch', 'web', '--project', ROOT], {
		detached: true,
		stdio: ['ignore', fd, fd],
		windowsHide: true
	})
	closeSync(fd)
	child.unref()
	writeFileSync(PID, JSON.stringify({ pid: child.pid, port: PORT, startedAt: new Date().toISOString() }), 'utf8')
	return child.pid
}

// 返回 ready / needs-hbuilder / exited / timeout
async function waitReady(pid) {
	const started = Date.now()
	while (Date.now() - started < WAIT_MS) {
		if (await ping()) return 'ready'
		const text = logText()
		if (/未检测到已打开的HBuilder/.test(text)) return 'needs-hbuilder'
		if (!alive(pid) && text.trim()) {
			// 进程已退出：有些版本起完服务就退出，给 5 秒兜底
			await sleep(5000)
			return (await ping()) ? 'ready' : 'exited'
		}
		await sleep(1000)
	}
	return 'timeout'
}

let result = 'timeout'
for (let attempt = 1; attempt <= 3; attempt++) {
	const pid = await launchWeb()
	console.log(`启动 HBuilderX web（pid ${pid}），等待 http://localhost:${PORT} …`)
	result = await waitReady(pid)
	if (result !== 'needs-hbuilder') break
	console.log('HBuilderX 未运行，先执行 cli open 再重试…')
	spawn(CLI, ['open'], { detached: true, stdio: 'ignore', windowsHide: true }).unref()
	await sleep(15000)
}

if (result === 'ready') {
	console.log(`就绪：http://localhost:${PORT}（日志 ${path.relative(ROOT, LOG)}；--tail 查看，--stop 停止）`)
	process.exit(0)
}
console.error(`启动失败（${result}），日志尾部：`)
tail(20)
process.exit(1)
