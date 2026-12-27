#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { analyzeGates } from './index.js'

const args = process.argv.slice(2)
const help = '用法：node cli.js [--json] 文件路径\n从标准输入读取时用 - 代替文件路径。'
const outputJSON = args.includes('--json')
const paths = args.filter(s => s !== '--json')

function format(r) {
  const s = r.summary
  const name = id => r.centers.find(c => c.id === id).label
  const label = { none: '未激活', personality: '人格', design: '设计', both: '双侧' }
  return [
    r.type + ' · ' + r.definition + '　' + r.reason,
    '激活闸门 ' + s.activeGates + '，已定义中心 ' + s.definedCenters,
    ...Object.keys(label).map(k => label[k] + '　' + (r.gates.filter(g => g.source === k).map(g => g.gate).join(' ') || '无')),
    '完整通道 ' + s.complete + '　' + r.completeChannels.join(' '),
    '悬挂通道 ' + s.hanging + '　' + r.channels.filter(c => c.state === 'hanging').map(c => c.id + '(缺' + c.missing[0] + ')').join(' '),
    '未激活通道 ' + s.inactive + '　' + r.channels.filter(c => c.state === 'inactive').map(c => c.id).join(' '),
    ...r.centers.map(c => c.label + '　' + (c.defined ? '第' + c.group + '组' : c.fullyOpen ? '完全开放' : '未定义')),
    '动力路径',
    ...(r.motorPaths.length ? r.motorPaths.map(p => p.centers.map(name).join(' → ') + '　' + p.channels.join(' / ')) : ['无'])
  ].join('\n')
}

if (args.includes('--help') || args.includes('-h')) {
  console.log(help)
} else if (paths.length !== 1 || paths[0].startsWith('--')) {
  console.error(help)
  process.exitCode = 2
} else {
  try {
    const text = readFileSync(paths[0] === '-' ? 0 : paths[0], 'utf8').replace(/^\uFEFF/, '')
    const report = analyzeGates(JSON.parse(text))
    console.log(outputJSON ? JSON.stringify(report) : format(report))
  } catch (e) {
    console.error(e instanceof SyntaxError ? '输入文件不是有效的 JSON。' : e.message)
    process.exitCode = 1
  }
}
