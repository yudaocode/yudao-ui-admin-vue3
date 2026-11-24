// 地图数据按需加载：每个地图 JSON 是独立 chunk，首次用到时才下载。
// - 中国地图：用宿主的 @/assets/map/json/china.json，注册名与宿主 CRM、商城页面相同，都是 'china'；
//   两边数据相同，谁先注册都一样。ECharts 对名为 'china' 的地图自带南海诸岛、钓鱼岛、标签偏移三项修正。
// - 省级、世界地图：宿主没有，仍用 ./maps 下的数据，以 'ajreport:' 前缀注册，避免与宿主其他页面注册的地图重名。
import echarts from '@/plugins/echarts'
// TODO @AI：可能要捉摸，怎么替代噢； DONE：中国地图改用宿主的数据和注册名；省级、世界地图宿主没有，仍由这里按需加载

/** 中国地图：宿主的数据与注册名 */
const CHINA = 'china'
const loadHostChina = () => import('@/assets/map/json/china.json').then((m) => m.default)

// 源 mapName 选项取值（world、中文省名） -> ./maps 下的文件名（不含 .json）
const MAP_FILES = {
  world: 'world',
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

/** 地图在 ECharts 中的注册名 */
export function mapName(name) {
  return name === CHINA ? CHINA : 'ajreport:' + name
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
  const loader = name === CHINA ? loadHostChina : file && mapModules['./maps/' + file + '.json']
  if (!loader) {
    throw new Error('未知的地图：' + name)
  }
  if (!pending[name]) {
    pending[name] = loader()
      .then((geoJson) => {
        // 只注册一次；registerMap 会就地解码 UTF8Encoding 压缩数据
        if (!echarts.getMap(registered)) {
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
