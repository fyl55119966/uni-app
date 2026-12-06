import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '../..')
const SVG_DIR = path.join(ROOT, 'design/icons')
const PNG_DIR = path.join(ROOT, 'static/icons')
const GOLD = '#D9A133'
const GRAY = '#8A8A8A'
const GOLD_SOFT = '#D8B36B'

const walRecord = `<rect x="16" y="12" width="50" height="60" rx="6"/><path d="M27 28 H55"/><path d="M27 40 H55"/><path d="M27 52 H44"/>`

const icCal = `<rect x="13" y="18" width="55" height="49" rx="8"/><path d="M13 32 H68"/><path d="M27 11 V23"/><path d="M54 11 V23"/>`

const walPay = `<path d="M9 27 A7 7 0 0 1 16 20 H58 A7 7 0 0 1 65 27 V31 H68 A4 4 0 0 1 72 35 V53 A7 7 0 0 1 65 60 H16 A7 7 0 0 1 9 53 Z"/><path d="M9 32 H58"/><circle cx="61" cy="41" r="4.4"/><path d="M22 42 V54"/><path d="M16 48 H28"/>`
const walCoin = `<path d="M13 38 V56 A7 7 0 0 0 20 63 H61 A7 7 0 0 0 68 56 V38"/><circle cx="13" cy="35" r="2.6"/><circle cx="68" cy="35" r="2.6"/><circle cx="13" cy="59" r="2.6"/><circle cx="68" cy="59" r="2.6"/><circle cx="40.5" cy="47" r="6.8"/><path d="M40.5 32 V15"/><path d="M34 22.5 L40.5 15.5 L47 22.5"/>`

const icBank = `<path d="M40.5 11 L70 26 H11 Z"/><circle cx="40.5" cy="20" r="1.7" fill="#E0C89B" stroke="none"/><path d="M18 30 V56 M32 30 V56 M49 30 V56 M63 30 V56"/><path d="M8 62 H73"/>`
const icClock = `<circle cx="40.5" cy="40.5" r="26"/><path d="M40.5 24 V41 L52 48"/>`

const icClockRetry = `<path d="M66.4 28.6 A26 26 0 1 0 65.7 50.6"/><path d="M62.8 25.4 L68 30.2 L61.9 34.8"/><path d="M40.5 27 V40.5 L34 47.5"/>`

const walScan = `<path d="M30 12 H18 A6 6 0 0 0 12 18 V30"/><path d="M51 12 H63 A6 6 0 0 1 69 18 V30"/><path d="M69 51 V63 A6 6 0 0 1 63 69 H51"/><path d="M12 51 V63 A6 6 0 0 0 18 69 H30"/><rect x="24" y="21" width="21" height="21" rx="6"/><path d="M52 24 V28"/><path d="M54 34 V48"/><path d="M27 51 H39"/>`
const walShield = `<path d="M40 10 L64 19 V38 C64 52 53 63 40 68 C27 63 16 52 16 38 V19 Z"/><path d="M30 39 L37 46 L51 31"/>`

const shield81 = `<path d="M40.5 9 L67 21.5 V41 C67 56.5 55 68.5 40.5 73 C26 68.5 14 56.5 14 41 V21.5 Z"/>`
const setPerson = `<circle cx="34" cy="26" r="11"/><path d="M13 62 C13 48 22 39 34 39 C42 39 48 43 52 49"/><path d="M62 45 V61"/><path d="M54 53 H70"/>`
const setVerify = `<path d="M40.50 8.80 L41.60 8.90 L42.69 9.20 L43.74 9.66 L44.75 10.28 L45.70 10.99 L46.61 11.76 L47.47 12.54 L48.30 13.29 L49.12 13.96 L49.95 14.54 L50.80 15.00 L51.70 15.34 L52.66 15.56 L53.69 15.70 L54.77 15.77 L55.92 15.83 L57.09 15.90 L58.28 16.03 L59.45 16.25 L60.56 16.59 L61.59 17.08 L62.51 17.71 L63.29 18.49 L63.92 19.41 L64.41 20.44 L64.75 21.55 L64.97 22.72 L65.10 23.91 L65.17 25.08 L65.23 26.22 L65.30 27.31 L65.44 28.34 L65.66 29.30 L66.00 30.20 L66.46 31.05 L67.04 31.88 L67.71 32.70 L68.46 33.53 L69.24 34.39 L70.01 35.30 L70.72 36.25 L71.34 37.26 L71.80 38.31 L72.10 39.40 L72.20 40.50 L72.10 41.60 L71.80 42.69 L71.34 43.74 L70.72 44.75 L70.01 45.70 L69.24 46.61 L68.46 47.47 L67.71 48.30 L67.04 49.12 L66.46 49.95 L66.00 50.80 L65.66 51.70 L65.44 52.66 L65.30 53.69 L65.23 54.77 L65.17 55.92 L65.10 57.09 L64.97 58.28 L64.75 59.45 L64.41 60.56 L63.92 61.59 L63.29 62.51 L62.51 63.29 L61.59 63.92 L60.56 64.41 L59.45 64.75 L58.28 64.97 L57.09 65.10 L55.92 65.17 L54.77 65.23 L53.69 65.30 L52.66 65.44 L51.70 65.66 L50.80 66.00 L49.95 66.46 L49.12 67.04 L48.30 67.71 L47.47 68.46 L46.61 69.24 L45.70 70.01 L44.75 70.72 L43.74 71.34 L42.69 71.80 L41.60 72.10 L40.50 72.20 L39.40 72.10 L38.31 71.80 L37.26 71.34 L36.25 70.72 L35.30 70.01 L34.39 69.24 L33.53 68.46 L32.70 67.71 L31.88 67.04 L31.05 66.46 L30.20 66.00 L29.30 65.66 L28.34 65.44 L27.31 65.30 L26.22 65.23 L25.08 65.17 L23.91 65.10 L22.72 64.97 L21.55 64.75 L20.44 64.41 L19.41 63.92 L18.49 63.29 L17.71 62.51 L17.08 61.59 L16.59 60.56 L16.25 59.45 L16.03 58.28 L15.90 57.09 L15.83 55.92 L15.77 54.78 L15.70 53.69 L15.56 52.66 L15.34 51.70 L15.00 50.80 L14.54 49.95 L13.96 49.12 L13.29 48.30 L12.54 47.47 L11.76 46.61 L10.99 45.70 L10.28 44.75 L9.66 43.74 L9.20 42.69 L8.90 41.60 L8.80 40.50 L8.90 39.40 L9.20 38.31 L9.66 37.26 L10.28 36.25 L10.99 35.30 L11.76 34.39 L12.54 33.53 L13.29 32.70 L13.96 31.88 L14.54 31.05 L15.00 30.20 L15.34 29.30 L15.56 28.34 L15.70 27.31 L15.77 26.22 L15.83 25.08 L15.90 23.91 L16.03 22.72 L16.25 21.55 L16.59 20.44 L17.08 19.41 L17.71 18.49 L18.49 17.71 L19.41 17.08 L20.44 16.59 L21.55 16.25 L22.72 16.03 L23.91 15.90 L25.08 15.83 L26.22 15.77 L27.31 15.70 L28.34 15.56 L29.30 15.34 L30.20 15.00 L31.05 14.54 L31.88 13.96 L32.70 13.29 L33.53 12.54 L34.39 11.76 L35.30 10.99 L36.25 10.28 L37.26 9.66 L38.31 9.20 L39.40 8.90 Z"/><path d="M30 41 L38 49 L53 32"/>`
const setAddress = `<path d="M40.5 74 C40.5 74 63 53 63 33.5 A22.5 22.5 0 0 0 18 33.5 C18 53 40.5 74 40.5 74 Z"/><circle cx="40.5" cy="33" r="8"/>`
const setShield = shield81 + `<circle cx="40.5" cy="39" r="7"/>`
const setShieldCheck = shield81 + `<path d="M29 39 L37 47 L53 30"/>`
const setClose = `<path d="M24 24 L57 57"/><path d="M57 24 L24 57"/>`

const rcyPick = `<g transform="rotate(-18 30 50)"><rect x="14" y="30" width="30" height="40" rx="4"/></g><g transform="rotate(10 43 41)"><rect x="26" y="17" width="34" height="46" rx="5"/></g><circle cx="38" cy="32" r="4"/>`
const rcyDeposit = `<circle cx="46" cy="33" r="18"/><path d="M13 37 A18 18 0 0 0 31 61"/>`
const rcyShip = `<path d="M40 12 L63 25 L40 38 L17 25 Z"/><path d="M17 25 V53 L40 66 V38"/><path d="M63 25 V53 L40 66"/><path d="M23 36 L31 41"/>`
const rcySettle = `<path d="M22 25 q4 -3 8 0 t8 0 t8 0 t8 0 V56 q-4 3 -8 0 t-8 0 t-8 0 t-8 0 Z"/><path d="M30 35 H43"/><path d="M30 43 H48"/><path d="M30 51 H53"/>`

const svcOrder = `<rect x="16" y="12" width="49" height="57" rx="7"/><rect x="30" y="7" width="21" height="12" rx="4"/><path d="M28 34 H53"/><path d="M28 46 H45"/>`
const svcPay = `<circle cx="40.5" cy="40.5" r="26"/><path d="M29 27 L40.5 43 L52 27"/><path d="M40.5 43 V55"/><path d="M30 45 H51"/><path d="M30 51 H51"/>`
const svcAccount = `<circle cx="40.5" cy="27" r="11"/><path d="M18 65 C18 51 27 44 40.5 44 C54 44 63 51 63 65"/>`
const svcOther = `<path d="M27 30 C27 21 33 16 41 16 C49 16 55 21 55 29 C55 35 51 38 46 41 C42 43 40 46 40 51"/><circle cx="40" cy="63" r="4"/>`

const svg = (body, color, stroke = 5) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="324" height="324" viewBox="0 0 81 81" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`

const home = `<path d="M13 38 L40.5 15 L68 38"/><path d="M20 33 V65 H61 V33"/><path d="M34 65 V48 H47 V65"/>`
const homeActive = `<path d="M20 33 H61 V65 H20 Z" fill="${GOLD}" stroke="none"/><path d="M13 38 L40.5 15 L68 38"/><path d="M34 65 V48 H47 V65" stroke="#FFF6E5"/>`
const coin = `<circle cx="40.5" cy="40.5" r="24"/><path d="M31 29 L40.5 41 L50 29"/><path d="M40.5 41 V56"/><path d="M33 45 H48"/><path d="M33 50 H48"/>`
const cart = `<path d="M12 18 H20 L27 51 H60 L66 27 H24"/><circle cx="31" cy="60" r="4"/><circle cx="55" cy="60" r="4"/>`
const user = `<circle cx="40.5" cy="29" r="10"/><path d="M20 65 C20 51 29 46 40.5 46 C52 46 61 51 61 65"/>`
const navCoin = `<ellipse cx="40.5" cy="30" rx="23" ry="10"/><path d="M17.5 30 V50 C17.5 55.5 27.8 60 40.5 60 C53.2 60 63.5 55.5 63.5 50 V30"/><path d="M30 38 L40.5 48 L51 38"/><path d="M40.5 48 V55"/>`
const navShop = `<path d="M16 33 L23 18 H58 L65 33 Z"/><path d="M20 33 V64 H61 V33"/><path d="M34 64 V48 H47 V64"/>`
const navRecycle = `<path d="M63 40 A22.5 22.5 0 0 1 24 57"/><path d="M24 57 L20 47"/><path d="M24 57 L34 56"/><path d="M18 40 A22.5 22.5 0 0 1 57 23"/><path d="M57 23 L48 20"/><path d="M57 23 L56 33"/>`
const navFans = `<circle cx="30" cy="30" r="9"/><path d="M13 62 C13 50 21 45 30 45 C39 45 47 50 47 62"/><circle cx="55" cy="37" r="7"/><path d="M49 62 C49 53 54 49 60 49 C66 49 70 53 70 60"/>`
const navBook = `<path d="M40.5 25 C33 19 22 19 15 22 V58 C22 55 33 55 40.5 61 C48 55 59 55 66 58 V22 C59 19 48 19 40.5 25 Z"/><path d="M40.5 25 V61"/>`
const back = `<path d="M50 18 L29 40.5 L50 63"/>`
const chevron = `<path d="M31 18 L52 40.5 L31 63"/>`
const search = `<circle cx="36" cy="36" r="17"/><path d="M48 48 L64 64"/>`
const ordPay = `<rect x="14" y="24" width="52" height="36" rx="6"/><path d="M14 34 H66"/><circle cx="56" cy="48" r="3"/>`
const ordPickup = `<path d="M40.5 14 L66 26 V55 L40.5 67 L15 55 V26 Z"/><path d="M15 26 L40.5 38 L66 26"/><path d="M40.5 38 V67"/>`
const ordShip = `<path d="M10 28 H46 V55 H10 Z"/><path d="M46 36 H60 L70 46 V55 H46"/><circle cx="24" cy="58" r="5"/><circle cx="58" cy="58" r="5"/>`
const ordReceive = `<rect x="16" y="18" width="49" height="50" rx="5"/><path d="M30 32 H51"/><path d="M30 44 H51"/><path d="M30 56 H42"/>`
const recDeliver = `<rect x="16" y="20" width="49" height="46" rx="5"/><path d="M16 32 H65"/><path d="M28 14 V26"/><path d="M53 14 V26"/>`
const recAccept = `<path d="M12 44 H50"/><path d="M40 34 L50 44 L40 54"/><path d="M56 24 H66 V64 H56"/>`
const recDone = `<rect x="16" y="18" width="49" height="50" rx="5"/><path d="M28 44 L37 53 L54 34"/>`
const recBreach = `<rect x="16" y="18" width="49" height="50" rx="5"/><path d="M30 34 L51 55"/><path d="M51 34 L30 55"/>`
const mCamera = `<rect x="12" y="24" width="57" height="40" rx="8"/><circle cx="40.5" cy="44" r="11"/><path d="M28 24 L33 16 H48 L53 24"/>`
const mStar = `<path d="M40.5 12 L49 31 L70 33 L54 47 L59 67 L40.5 56 L22 67 L27 47 L11 33 L32 31 Z"/>`
const mTicket = `<path d="M12 26 H69 V38 A6 6 0 0 0 69 50 V62 H12 V50 A6 6 0 0 0 12 38 Z"/><path d="M30 26 V62" stroke-dasharray="4 6"/>`
const mCard = `<rect x="10" y="22" width="61" height="40" rx="6"/><path d="M10 34 H71"/><path d="M20 50 H36"/>`
const mInvoice = `<path d="M18 12 H63 V69 L56 63 L49 69 L42 63 L35 69 L28 63 L21 69 L18 66 Z"/><path d="M28 28 H53"/><path d="M28 40 H53"/><path d="M28 52 H44"/>`
const navGear = `<path d="M14.25 40.5 L27.4 18.3 L53.6 18.3 L66.75 40.5 L53.6 62.7 L27.4 62.7 Z"/><circle cx="40.5" cy="40.5" r="9.2"/>`
const navBell = `<path d="M22 55 V42 C22 26 29 14.5 40.5 14.5 C52 14.5 59 26 59 42 V55"/><rect x="36.3" y="9" width="8.4" height="8" rx="3" fill="#565656" stroke="none"/><path d="M19.5 55 H61.5"/><path d="M34.5 61 A6 6 0 0 0 46.5 61 Z" fill="#565656" stroke="none"/>`
const mineBadge = `<path d="M 76.30 40.50 L 76.07 41.74 L 75.42 42.94 L 74.41 44.06 L 73.17 45.09 L 71.83 46.02 L 70.53 46.88 L 69.41 47.71 L 68.57 48.55 L 68.08 49.46 L 67.94 50.49 L 68.13 51.66 L 68.55 52.99 L 69.09 54.44 L 69.63 55.99 L 70.03 57.55 L 70.19 59.05 L 70.01 60.40 L 69.46 61.54 L 68.55 62.41 L 67.32 63.00 L 65.84 63.32 L 64.23 63.42 L 62.60 63.38 L 61.04 63.31 L 59.65 63.32 L 58.48 63.51 L 57.55 63.96 L 56.83 64.71 L 56.29 65.77 L 55.85 67.09 L 55.43 68.59 L 54.96 70.15 L 54.37 71.65 L 53.61 72.96 L 52.67 73.95 L 51.56 74.55 L 50.31 74.72 L 48.97 74.46 L 47.59 73.85 L 46.23 72.99 L 44.93 72.00 L 43.71 71.03 L 42.58 70.22 L 41.52 69.69 L 40.50 69.50 L 39.48 69.69 L 38.42 70.22 L 37.29 71.03 L 36.07 72.00 L 34.77 72.99 L 33.41 73.85 L 32.03 74.46 L 30.69 74.72 L 29.44 74.55 L 28.33 73.95 L 27.39 72.96 L 26.63 71.65 L 26.04 70.15 L 25.57 68.59 L 25.15 67.09 L 24.71 65.77 L 24.17 64.71 L 23.45 63.96 L 22.52 63.51 L 21.35 63.32 L 19.96 63.31 L 18.40 63.38 L 16.77 63.42 L 15.16 63.32 L 13.68 63.00 L 12.45 62.41 L 11.54 61.54 L 10.99 60.40 L 10.81 59.05 L 10.97 57.55 L 11.37 55.99 L 11.91 54.44 L 12.45 52.99 L 12.87 51.66 L 13.06 50.49 L 12.92 49.46 L 12.43 48.55 L 11.59 47.71 L 10.47 46.88 L 9.17 46.02 L 7.83 45.09 L 6.59 44.06 L 5.58 42.94 L 4.93 41.74 L 4.70 40.50 L 4.93 39.26 L 5.58 38.06 L 6.59 36.94 L 7.83 35.91 L 9.17 34.98 L 10.47 34.12 L 11.59 33.29 L 12.43 32.45 L 12.92 31.54 L 13.06 30.51 L 12.87 29.34 L 12.45 28.01 L 11.91 26.56 L 11.37 25.01 L 10.97 23.45 L 10.81 21.95 L 10.99 20.60 L 11.54 19.46 L 12.45 18.59 L 13.68 18.00 L 15.16 17.68 L 16.77 17.58 L 18.40 17.62 L 19.96 17.69 L 21.35 17.68 L 22.52 17.49 L 23.45 17.04 L 24.17 16.29 L 24.71 15.23 L 25.15 13.91 L 25.57 12.41 L 26.04 10.85 L 26.63 9.35 L 27.39 8.04 L 28.33 7.05 L 29.44 6.45 L 30.69 6.28 L 32.03 6.54 L 33.41 7.15 L 34.77 8.01 L 36.07 9.00 L 37.29 9.97 L 38.42 10.78 L 39.48 11.31 L 40.50 11.50 L 41.52 11.31 L 42.58 10.78 L 43.71 9.97 L 44.93 9.00 L 46.23 8.01 L 47.59 7.15 L 48.97 6.54 L 50.31 6.28 L 51.56 6.45 L 52.67 7.05 L 53.61 8.04 L 54.37 9.35 L 54.96 10.85 L 55.43 12.41 L 55.85 13.91 L 56.29 15.23 L 56.83 16.29 L 57.55 17.04 L 58.48 17.49 L 59.65 17.68 L 61.04 17.69 L 62.60 17.62 L 64.23 17.58 L 65.84 17.68 L 67.32 18.00 L 68.55 18.59 L 69.46 19.46 L 70.01 20.60 L 70.19 21.95 L 70.03 23.45 L 69.63 25.01 L 69.09 26.56 L 68.55 28.01 L 68.13 29.34 L 67.94 30.51 L 68.08 31.54 L 68.57 32.45 L 69.41 33.29 L 70.53 34.12 L 71.83 34.98 L 73.17 35.91 L 74.41 36.94 L 75.42 38.06 L 76.07 39.26 Z" fill="#F5D091" stroke="none"/><path d="M29.5 41.5 L37.2 49.6 L52.5 31.8" fill="none" stroke="#FFFDF8" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/>`
const mineCopy = `<rect x="13" y="17" width="55" height="57" rx="6"/><rect x="30" y="8" width="21" height="14" rx="5"/>`

const icEmptyBox = `<path d="M38.2 3.8 L70.6 20 L70.6 61.4 L39.1 77.6 L6.7 61.4 L6.7 20 Z"/><path d="M6.7 20 L39.1 36.2 L70.6 20"/><path d="M39.1 36.2 V77.6"/><path d="M56 12.7 L21.1 27.2"/><path d="M14.8 38 L27.4 45.2"/>`

const MINE_GRAY = '#6F6F6F'

const menuSell = `<rect x="5" y="11" width="71" height="50" rx="9"/><circle cx="37.5" cy="33" r="13.3"/><path d="M60 47 H76"/><path d="M76 47 L62 61"/><path d="M57 61 H72"/>`
const menuSubsidy = `<path d="M40.5 5 L46.6 17.6 L60.5 19.5 L50.4 29.2 L52.8 43 L40.5 36.4 L28.2 43 L30.6 29.2 L20.5 19.5 L34.4 17.6 Z"/><path d="M40.5 43 V55"/><path d="M28.7 55 H58.3"/><path d="M28.7 55 L26.4 64"/><path d="M58.3 55 L60.6 64"/><path d="M26.4 64 H60.6"/><path d="M19.7 70 H61.3"/>`
const menuCoupon = `<path d="M11 18 H71 A5.3 5.3 0 0 1 76.5 23.4 V32.6 A7.9 7.9 0 0 0 76.5 48.4 V57.6 A5.3 5.3 0 0 1 71 62.9 H11 A5.3 5.3 0 0 1 5.5 57.6 V48.4 A7.9 7.9 0 0 0 5.5 32.6 V23.4 A5.3 5.3 0 0 1 11 18 Z"/><path d="M19.3 25 V56" stroke-dasharray="3.6 3.6" stroke-linecap="butt"/><path d="M61.5 25 V56" stroke-dasharray="3.6 3.6" stroke-linecap="butt"/>`
const menuBank = `<rect x="5.5" y="12.8" width="71" height="55.4" rx="6"/><path d="M5.5 31.3 H76.5" stroke-width="7.9"/><rect x="10.4" y="47.1" width="13.2" height="13.2" rx="1" fill="${MINE_GRAY}" stroke="none"/>`
const menuInvoice = `<path d="M5.5 12 L8.9 7.5 L12.3 12 L15.7 7.5 L19.1 12 L22.5 7.5 L25.9 12 L29.3 7.5 L32.7 12 L36.1 7.5 L39.5 12 L42.9 7.5 L46.3 12 L49.7 7.5 L53.1 12 L56.5 7.5 L59.9 12 L63.3 7.5 L66.7 12 L70.1 7.5 L73.5 12 L76.5 7.5 V69 L73.1 73.5 L69.7 69 L66.3 73.5 L62.9 69 L59.5 73.5 L56.1 69 L52.7 73.5 L49.3 69 L45.9 73.5 L42.5 69 L39.1 73.5 L35.7 69 L32.3 73.5 L28.9 69 L25.5 73.5 L22.1 69 L18.7 73.5 L15.3 69 L11.9 73.5 L8.5 69 L5.5 73.5 Z"/><path d="M18.5 23.8 H55"/><path d="M18.5 33.1 H55"/><path d="M18.5 42.3 H55"/><path d="M18.5 51.5 H55"/><path d="M60.3 23.8 H68.2"/><path d="M60.3 33.1 H68.2"/><path d="M60.3 42.3 H68.2"/><path d="M60.3 51.5 H68.2"/>`
const menuGuide = `<path d="M6.2 12 V6 H74.8 V77.4 H6.2 V16"/><path d="M6.2 22 H6.2"/><path d="M39.1 8.9 V39.2 L51.3 26.5 L63.6 39.2 V8.9"/><path d="M3.5 28.1 H14.5"/><path d="M3.5 37.7 H14.5"/><path d="M3.5 56.9 H14.5"/>`

const fansMe = `<circle cx="34" cy="22" r="9"/><path d="M18 56 C18 43 25 37 34 37 C43 37 50 43 50 56"/><path d="M60 44 V58 M53 51 H67"/>`

const fansEmpty = `<path d="M12 12 L18 6 L24 12 L30 6 L36 12 L42 6 L48 12 L54 6 L60 12 L66 6 L70 11 V70 L64 76 L58 70 L52 76 L46 70 L40 76 L34 70 L28 76 L22 70 L16 76 L10 70 Z"/><path d="M24 28 H56"/><path d="M24 40 H56"/><path d="M24 52 H44"/>`

const shipIcon = `<rect x="4" y="6" width="74" height="50" rx="8"/><path d="M14 24 H36"/><path d="M14 36 H28"/><rect x="50" y="14" width="22" height="22" rx="4"/><circle cx="26" cy="58" r="7"/><circle cx="58" cy="58" r="7"/>`

const fabHeadset = `<path d="M9.5 34 A31 31 0 0 1 71.5 34"/><rect x="0.5" y="33" width="18" height="29" rx="8"/><rect x="62.5" y="33" width="18" height="29" rx="8"/><path d="M70 60 V66 C70 71 66 73.5 59 73.5 H44"/>`

const invLink = `<rect x="47" y="18" width="22" height="40" rx="11" transform="rotate(45 58 38)"/><rect x="27" y="38" width="22" height="40" rx="11" transform="rotate(45 38 58)"/>`
const invUserPlus = `<circle cx="34" cy="26" r="12"/><path d="M14 64a20 20 0 0 1 34-13"/><path d="M64 44V62"/><path d="M55 53H73"/>`
const invTicket = `<rect x="16" y="28" width="30" height="40" rx="7" transform="rotate(-16 31 48)"/><rect x="36" y="20" width="34" height="46" rx="8" transform="rotate(10 53 43)" fill="#FDF3E3"/><circle cx="56" cy="31" r="3.6"/>`
const invRings = `<circle cx="46" cy="32" r="16"/><path d="M33 62a16 16 0 0 1-18-15"/>`
const invEmpty = `<rect x="14" y="26" width="32" height="42" rx="8" transform="rotate(-12 30 47)" stroke-width="4"/><rect x="38" y="20" width="32" height="44" rx="8" transform="rotate(10 54 42)" fill="#FFFFFF" stroke-width="4"/><circle cx="56" cy="31" r="3.4" stroke-width="4"/>`

const orderCopy = '<rect x="14" y="16" width="46" height="46" rx="10"/><rect x="36" y="34" width="46" height="46" rx="10" fill="#FFFFFF"/>'

const orderFilter = '<path d="M14 22 H66 L44 48 V68 L36 62 V48 Z"/>'

const icons = [
  { name: 'tab-home', color: GRAY, body: home },
  { name: 'tab-home-active', color: GOLD, body: homeActive },
  { name: 'tab-coin', color: GRAY, body: coin },
  { name: 'tab-coin-active', color: GOLD, body: coin },
  { name: 'tab-shop', color: GRAY, body: cart },
  { name: 'tab-shop-active', color: GOLD, body: cart },
  { name: 'tab-user', color: GRAY, body: user },
  { name: 'tab-user-active', color: GOLD, body: user },
  { name: 'nav-coin', color: GOLD, body: navCoin },
  { name: 'nav-shop', color: GOLD, body: navShop },
  { name: 'nav-recycle', color: GOLD, body: navRecycle },
  { name: 'nav-fans', color: GOLD, body: navFans },
  { name: 'nav-book', color: GOLD, body: navBook },
  { name: 'ic-back', color: GOLD, body: back },
  { name: 'ic-back-cream', color: '#FFFBA6', stroke: 5.6, body: back, size: 96 },
  { name: 'ic-chevron', color: GOLD, body: chevron },
  { name: 'ic-search', color: GOLD, body: search },
	{ name: 'ic-search-grey', color: '#91949A', stroke: 5.4, body: search, size: 96 },
	{ name: 'svc-order', color: '#6C9BFF', stroke: 5, body: svcOrder, size: 96 },
	{ name: 'svc-pay', color: '#2FA36B', stroke: 5, body: svcPay, size: 96 },
	{ name: 'svc-account', color: '#7C86F5', stroke: 5, body: svcAccount, size: 96 },
	{ name: 'svc-other', color: '#F0A03C', stroke: 5, body: svcOther, size: 96 },
	{ name: 'rcy-pick', color: '#8A6A0F', stroke: 4, body: rcyPick, size: 96 },
	{ name: 'rcy-deposit', color: '#8A6A0F', stroke: 4, body: rcyDeposit, size: 96 },
	{ name: 'rcy-ship', color: '#8A6A0F', stroke: 4, body: rcyShip, size: 96 },
	{ name: 'rcy-settle', color: '#8A6A0F', stroke: 4, body: rcySettle, size: 96 },
	{ name: 'set-person', color: '#D8B36B', stroke: 4.6, body: setPerson, size: 96 },
	{ name: 'set-verify', color: '#D8B36B', stroke: 4.6, body: setVerify, size: 96 },
	{ name: 'set-address', color: '#D8B36B', stroke: 4.6, body: setAddress, size: 96 },
	{ name: 'set-shield', color: '#D8B36B', stroke: 4.6, body: setShield, size: 96 },
	{ name: 'set-shield-check', color: '#D8B36B', stroke: 4.6, body: setShieldCheck, size: 96 },
	{ name: 'set-close', color: '#D8B36B', stroke: 4.6, body: setClose, size: 96 },
	{ name: 'ic-shield-grey', color: '#9A948C', stroke: 4.6, body: shield81, size: 96 },
	{ name: 'ic-cal', color: '#C8A24A', stroke: 4.4, body: icCal, size: 96 },
	{ name: 'ic-bank', color: '#E0C89B', stroke: 4, body: icBank, size: 120 },
	{ name: 'ic-clock', color: '#C8A24A', stroke: 4, body: icClock, size: 96 },
	{ name: 'ic-clock-retry', color: '#D4C094', stroke: 3.1, body: icClockRetry, size: 96 },
	{ name: 'wal-pay', color: '#C8A24A', stroke: 4.2, body: walPay, size: 96 },
	{ name: 'wal-coin', color: '#C8A24A', stroke: 4.2, body: walCoin, size: 96 },
	{ name: 'wal-record', color: '#C8A24A', stroke: 5, body: walRecord, size: 96 },
	{ name: 'wal-scan', color: '#C8A24A', stroke: 5, body: walScan, size: 96 },
	{ name: 'wal-shield', color: '#C8A24A', stroke: 5, body: walShield, size: 96 },
  { name: 'ord-pay', color: GOLD, body: ordPay },
  { name: 'ord-pickup', color: GOLD, body: ordPickup },
  { name: 'ord-ship', color: GOLD, body: ordShip },
  { name: 'ord-receive', color: GOLD, body: ordReceive },
  { name: 'rec-deliver', color: GOLD, body: recDeliver },
  { name: 'rec-accept', color: GOLD, body: recAccept },
  { name: 'rec-done', color: GOLD, body: recDone },
  { name: 'rec-breach', color: GOLD, body: recBreach },
  { name: 'm-camera', color: GOLD, body: mCamera },
  { name: 'm-star', color: GOLD, body: mStar },
  { name: 'm-ticket', color: GOLD, body: mTicket },
  { name: 'm-card', color: GOLD, body: mCard },
  { name: 'm-invoice', color: GOLD, body: mInvoice },
  { name: 'mine-gear', color: '#565656', stroke: 4.5, body: navGear, size: 324 },
  { name: 'mine-bell', color: '#565656', stroke: 4.5, body: navBell, size: 324 },
  { name: 'mine-badge', color: '#F5D091', stroke: 0, body: mineBadge, size: 324 },
  { name: 'mine-copy', color: '#A9A49C', stroke: 5.2, body: mineCopy, size: 324 },
  { name: 'menu-sell', color: MINE_GRAY, stroke: 5.4, body: menuSell, size: 96 },
  { name: 'menu-subsidy', color: MINE_GRAY, stroke: 5.4, body: menuSubsidy, size: 96 },
  { name: 'menu-coupon', color: MINE_GRAY, stroke: 5.4, body: menuCoupon, size: 96 },
  { name: 'menu-bank', color: MINE_GRAY, stroke: 5.4, body: menuBank, size: 96 },
  { name: 'menu-invoice', color: MINE_GRAY, stroke: 5.4, body: menuInvoice, size: 96 },
  { name: 'menu-guide', color: MINE_GRAY, stroke: 5.4, body: menuGuide, size: 96 },
  { name: 'ic-back-fans', color: '#D9A133', stroke: 5.6, body: back, size: 96 },
	{ name: 'ic-back-dark', color: '#403E39', stroke: 5.6, body: back, size: 96 },
  { name: 'fans-me', color: '#E9AA06', stroke: 5, body: fansMe, size: 96 },
  { name: 'fans-empty', color: '#E9E9E4', stroke: 5, body: fansEmpty, size: 96 },
  { name: 'ic-ship', color: '#D8B36B', stroke: 5, body: shipIcon, size: 96 },
  { name: 'fab-headset', color: '#D8B36B', stroke: 5, body: fabHeadset, size: 96 },
  { name: 'ic-empty-box', color: GOLD_SOFT, body: icEmptyBox, size: 324 },
  { name: 'inv-link', color: '#D9A133', stroke: 4.6, body: invLink, size: 96 },
  { name: 'inv-user-plus', color: '#D9A133', stroke: 4.6, body: invUserPlus, size: 96 },
  { name: 'inv-ticket', color: '#D9A133', stroke: 4.4, body: invTicket, size: 96 },
  { name: 'inv-rings', color: '#D9A133', stroke: 4.6, body: invRings, size: 96 },
  { name: 'inv-empty-ticket', color: '#EFD9B2', stroke: 4.4, body: invEmpty, size: 324 },
  { name: 'order-copy', color: '#C9A96A', stroke: 4.4, body: orderCopy, size: 96 },
  { name: 'order-filter', color: '#C9A96A', stroke: 4.6, body: orderFilter, size: 96 }
]

await mkdir(SVG_DIR, { recursive: true })
await mkdir(PNG_DIR, { recursive: true })

const only = process.argv.slice(2)
const targets = only.length ? icons.filter((icon) => only.includes(icon.name)) : icons

for (const icon of targets) {
  const source = svg(icon.body, icon.color)
  const size = icon.size || 81
  await writeFile(path.join(SVG_DIR, `${icon.name}.svg`), source)
  await sharp(Buffer.from(source))
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(path.join(PNG_DIR, `${icon.name}.png`))
}

console.log(`built ${targets.length} icons -> static/icons`)
