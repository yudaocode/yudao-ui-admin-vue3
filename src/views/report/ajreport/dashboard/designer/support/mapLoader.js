// 地图数据按需加载：每个地图 JSON 是独立 chunk，首次用到时才下载，
// 并以 'ajreport:' 前缀注册到 ECharts，避免与宿主其他页面注册的地图重名。
import echarts from '@/plugins/echarts'
// TODO @AI：可能要捉摸，怎么替代噢；

// 源 mapName 选项取值（world、china、中文省名） -> ./maps 下的文件名（不含 .json）
const MAP_FILES = {
  world: 'world',
  china: 'china',
  安徽: 'province/anhui',
  澳门: 'province/aomen',
  北京: 'province/beijing',
  重庆: 'province/chongqing',
  福建: 'province/fujian',
  甘肃: 'province/gansu',
  广东: 'province/guangdong',
  广西: 'province/guangxi',
  贵州: 'province/guizhou',
  海南: 'province/hainan',
  河北: 'province/hebei',
  黑龙江: 'province/heilongjiang',
  河南: 'province/henan',
  湖北: 'province/hubei',
  湖南: 'province/hunan',
  江苏: 'province/jiangsu',
  江西: 'province/jiangxi',
  吉林: 'province/jilin',
  辽宁: 'province/liaoning',
  内蒙古: 'province/neimenggu',
  宁夏: 'province/ningxia',
  青海: 'province/qinghai',
  山东: 'province/shandong',
  上海: 'province/shanghai',
  山西: 'province/shanxi',
  陕西: 'province/shanxi1',
  四川: 'province/sichuan',
  台湾: 'province/taiwan',
  天津: 'province/tianjin',
  香港: 'province/xianggang',
  新疆: 'province/xinjiang',
  西藏: 'province/xizang',
  云南: 'province/yunnan',
  浙江: 'province/zhejiang'
}

// 懒加载：键形如 './maps/province/anhui.json'
const mapModules = import.meta.glob('./maps/**/*.json', { import: 'default' })

// 并发去重：同一地图正在加载时复用同一个 Promise
const pending = {}

// ECharts 对名字恰为 'china' 的地图内置三项修正（南海诸岛小地图、钓鱼岛、广东/香港/澳门/天津的标签偏移）。
// 这里注册名带 'ajreport:' 前缀，内置修正不会触发，所以对 china 在注册前把同样的修正写进 GeoJSON，
// 与 AJ 原版（注册名为 'china'）的外观一致。
function decodeUtf8Ring(str, offset, scale) {
  const result = []
  let prevX = offset[0]
  let prevY = offset[1]
  for (let i = 0; i < str.length; i += 2) {
    let x = str.charCodeAt(i) - 64
    let y = str.charCodeAt(i + 1) - 64
    x = (x >> 1) ^ -(x & 1)
    y = (y >> 1) ^ -(y & 1)
    prevX += x
    prevY += y
    result.push([prevX / scale, prevY / scale])
  }
  return result
}

function decodeUtf8GeoJson(json) {
  if (!json.UTF8Encoding) return
  const scale = json.UTF8Scale == null ? 1024 : json.UTF8Scale
  json.features.forEach((feature) => {
    const geometry = feature.geometry
    const offsets = geometry && geometry.encodeOffsets
    if (!offsets) return
    const rings = (list, offs) => list.map((ring, i) => decodeUtf8Ring(ring, offs[i], scale))
    if (geometry.type === 'Polygon') {
      geometry.coordinates = rings(geometry.coordinates, offsets)
    } else if (geometry.type === 'MultiPolygon') {
      geometry.coordinates = geometry.coordinates.map((r, i) => rings(r, offsets[i]))
    }
    delete geometry.encodeOffsets
  })
  json.UTF8Encoding = false
}

const NANHAI_NAME = '南海诸岛'
const NANHAI_COORD = [126, 25]
// 与 echarts/lib/coord/geo/fix/nanhai.js 相同的点集
const NANHAI_POINTS = [
  [[0, 3.5], [7, 11.2], [15, 11.9], [30, 7], [42, 0.7], [52, 0.7], [56, 7.7], [59, 0.7], [64, 0.7], [64, 0], [5, 0], [0, 3.5]],
  [[13, 16.1], [19, 14.7], [16, 21.7], [11, 23.1], [13, 16.1]],
  [[12, 32.2], [14, 38.5], [15, 38.5], [13, 32.2], [12, 32.2]],
  [[16, 47.6], [12, 53.2], [13, 53.2], [18, 47.6], [16, 47.6]],
  [[6, 64.4], [8, 70], [9, 70], [8, 64.4], [6, 64.4]],
  [[23, 82.6], [29, 79.8], [30, 79.8], [25, 82.6], [23, 82.6]],
  [[37, 70.7], [43, 62.3], [44, 62.3], [39, 70.7], [37, 70.7]],
  [[48, 51.1], [51, 45.5], [53, 45.5], [50, 51.1], [48, 51.1]],
  [[51, 35], [51, 28.7], [53, 28.7], [53, 35], [51, 35]],
  [[52, 22.4], [55, 17.5], [56, 17.5], [53, 22.4], [52, 22.4]],
  [[58, 12.6], [62, 7], [63, 7], [60, 12.6], [58, 12.6]],
  [[0, 3.5], [0, 93.1], [64, 93.1], [64, 0], [63, 0], [63, 92.4], [1, 92.4], [1, 3.5], [0, 3.5]]
]
// 与 echarts/lib/coord/geo/fix/diaoyuIsland.js 相同
const DIAOYU_RING = [
  [123.45165252685547, 25.73527164402261],
  [123.49731445312499, 25.73527164402261],
  [123.49731445312499, 25.750734064600884],
  [123.45165252685547, 25.750734064600884],
  [123.45165252685547, 25.73527164402261]
]
// 与 echarts/lib/coord/geo/fix/textCoord.js 相同的标签中心偏移
const COORDS_OFFSET = { 南海诸岛: [32, 80], 广东: [0, -10], 香港: [10, 5], 澳门: [-10, 10], 天津: [5, 5] }

function applyChinaFixes(json) {
  if (json.__ajFixed) return
  decodeUtf8GeoJson(json)
  if (!json.features.some((f) => f.properties && f.properties.name === NANHAI_NAME)) {
    json.features.push({
      type: 'Feature',
      properties: { name: NANHAI_NAME, cp: NANHAI_COORD.slice() },
      geometry: {
        type: 'MultiPolygon',
        coordinates: NANHAI_POINTS.map((ring) => [
          ring.map((p) => [p[0] / 10.5 + NANHAI_COORD[0], p[1] / (-10.5 / 0.75) + NANHAI_COORD[1]])
        ])
      }
    })
  }
  json.features.forEach((f) => {
    const props = f.properties
    if (!props) return
    if (props.name === '台湾' && f.geometry && f.geometry.type === 'MultiPolygon') {
      f.geometry.coordinates.push([DIAOYU_RING])
    }
    const fix = COORDS_OFFSET[props.name]
    if (fix) {
      const cp = (props.cp || []).slice()
      if (cp.length === 2) {
        cp[0] += fix[0] / 10.5
        cp[1] += -fix[1] / (10.5 / 0.75)
        props.cp = cp
      }
    }
  })
  Object.defineProperty(json, '__ajFixed', { value: true, enumerable: false })
}

/** 地图在 ECharts 中的注册名 */
export function mapName(name) {
  return 'ajreport:' + name
}

/**
 * 确保地图已注册，返回注册名。
 * @param {string} name 源 mapName 选项取值，如 'world'、'china'、'安徽'
 */
export async function loadMap(name) {
  const registered = mapName(name)
  if (echarts.getMap(registered)) {
    return registered
  }
  const file = Object.prototype.hasOwnProperty.call(MAP_FILES, name) ? MAP_FILES[name] : undefined
  const loader = file && mapModules['./maps/' + file + '.json']
  if (!loader) {
    throw new Error('未知的地图：' + name)
  }
  if (!pending[name]) {
    pending[name] = loader()
      .then((geoJson) => {
        // 只注册一次；registerMap 会就地解码 UTF8Encoding 压缩数据
        if (!echarts.getMap(registered)) {
          if (name === 'china') applyChinaFixes(geoJson)
          echarts.registerMap(registered, geoJson)
        }
        return registered
      })
      .finally(() => {
        delete pending[name]
      })
  }
  return pending[name]
}
