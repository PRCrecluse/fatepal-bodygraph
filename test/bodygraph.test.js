import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { analyzeGates } from '../index.js'

const run = (personality, design = []) => analyzeGates({ personality, design })
const example = name => JSON.parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url), 'utf8'))
const all = Array.from({ length: 64 }, (_, i) => i + 1)

test('上海示例与公开说明中的四条通道、两组中心相符', () => {
  const result = analyzeGates(example('shanghai'))
  assert.deepEqual(result.completeChannels, ['10-34', '13-33', '27-50', '30-41'])
  assert.deepEqual(result.summary, { activeGates: 24, complete: 4, hanging: 20, inactive: 12, definedCenters: 6 })
  assert.equal(result.type, '显示生产者')
  assert.equal(result.definition, '二分人')
  assert.deepEqual(result.groups, [['throat', 'g', 'sacral', 'spleen'], ['solarPlexus', 'root']])
  assert.deepEqual(result.motorPaths, [{ motor: 'sacral', centers: ['sacral', 'g', 'throat'], channels: ['10-34', '13-33'] }])
})

test('无激活、无定义与完全开放', () => {
  const r = run([])
  assert.equal(r.typeCode, 'reflector')
  assert.equal(r.definition, '无定义')
  assert.ok(r.centers.every(c => c.fullyOpen && !c.defined && c.group === null))
  assert.equal(r.summary.inactive, 36)
})

test('同侧重复值去重，双侧来源单列，悬挂不定义中心', () => {
  const r = run([34, 34], [34])
  assert.equal(r.gates[33].source, 'both')
  assert.equal(r.summary.activeGates, 1)
  assert.equal(r.summary.hanging, 3)
  assert.equal(r.groups.length, 0)
  const sacral = r.centers.find(c => c.id === 'sacral')
  assert.equal(sacral.fullyOpen, false)
  assert.equal(sacral.defined, false)
})

test('跨列接通并沿两个通道传递，未激活端点明确标出', () => {
  const r = analyzeGates(example('bridge'))
  assert.deepEqual(r.motorPaths[0].channels, ['2-14', '1-8'])
  assert.deepEqual(r.channels.find(c => c.state === 'hanging').missing, [35])
  assert.equal(r.gates[0].source, 'both')
  assert.equal(r.gates[1].source, 'personality')
  assert.equal(r.gates[13].source, 'design')
  assert.equal(r.gates[34].source, 'none')
})

test('封闭环中使用最短通道且不重复中心', () => {
  const r = run([10, 20, 34, 57])
  assert.equal(r.summary.complete, 6)
  assert.equal(r.groups.length, 1)
  assert.deepEqual(r.motorPaths[0].channels, ['20-34'])
})

test('各类型的最小示例', () => {
  for (const [pair, expected] of [
    [[8], '反映者'], [[1, 8], '投射者'], [[21, 45], '显示者'],
    [[2, 14], '生产者'], [[20, 34], '显示生产者']
  ]) assert.equal(run(pair).type, expected)
})

test('喉咙和动力都定义但分居两组时不算连通', () => {
  const r = run([1, 8, 30, 41])
  assert.equal(r.type, '投射者')
  assert.equal(r.definition, '二分人')
  assert.deepEqual(r.motorPaths, [])
})

test('与喉咙连通的动力中心无需是骶骨', () => {
  const r = run([3, 60, 21, 45])
  assert.equal(r.type, '显示生产者')
  assert.deepEqual(r.motorPaths.map(p => p.motor), ['ego'])
})

test('存在四个互不相连的中心对', () => {
  const r = run([61, 24, 1, 8, 26, 44, 30, 41])
  assert.equal(r.definition, '四分人')
  assert.equal(r.summary.definedCenters, 8)
})

test('遍历单个闸门，完整通道为零', () => {
  for (const g of all) assert.equal(run([g]).summary.complete, 0)
})

test('所有闸门都有中心归属，36 对边唯一且可单独接通', () => {
  const r = run(all, all)
  assert.equal(r.summary.complete, 36)
  assert.equal(new Set(r.completeChannels).size, 36)
  assert.equal(r.gates.length, 64)
  assert.equal(r.centers.length, 9)
  assert.deepEqual(r.centers.flatMap(c => c.activeGates).sort((a, b) => a - b), all)
  assert.equal(r.groups.length, 1)
  assert.equal(r.motorPaths.length, 4)
  for (const edge of r.channels) {
    const [a, b] = edge.gates
    assert.ok(a < b)
    assert.notEqual(edge.centers[0], edge.centers[1])
    assert.deepEqual(run([b], [a]).completeChannels, [edge.id])
    assert.deepEqual(run([a, b]).completeChannels, [edge.id])
  }
})

test('非法输入、遗漏列和爻值均被拒绝', () => {
  for (const bad of [null, undefined, {}, [], { design: [] }, { personality: [], design: '12' }]) {
    assert.throws(() => analyzeGates(bad), TypeError)
  }
  for (const x of [2.4, '12', null, NaN, true]) assert.throws(() => run([x]), TypeError)
  for (const x of [-1, 0, 65]) assert.throws(() => run([], [x]), RangeError)
})

test('输入只读，调用方修改结果不影响下一次分析', () => {
  const first = run(Object.freeze([1, 8]))
  first.channels[0].gates[0] = 99
  first.centers[0].activeGates.push(200)
  assert.deepEqual(run([1, 8]).channels[0].gates, [1, 8])
  assert.deepEqual(run([]).centers[0].activeGates, [])
})

const cli = (args, input = '') => spawnSync(process.execPath, ['cli.js', ...args], {
  cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', input
})

test('命令行文件与标准输入的输出可复核', () => {
  const readable = cli(['examples/shanghai.json'])
  assert.equal(readable.status, 0)
  assert.match(readable.stdout, /骶骨 → 自我 → 喉咙/)
  const report = cli(['--json', '-'], JSON.stringify(example('bridge')))
  assert.equal(report.status, 0)
  assert.deepEqual(JSON.parse(report.stdout), analyzeGates(example('bridge')))
})

test('CLI 失败时不输出伪造结果', () => {
  for (const text of ['{', '{"personality":[100],"design":[]}']) {
    const r = cli(['--json', '-'], text)
    assert.equal(r.status, 1)
    assert.equal(r.stdout, '')
    assert.ok(r.stderr.length > 0)
  }
  assert.equal(cli([]).status, 2)
})
