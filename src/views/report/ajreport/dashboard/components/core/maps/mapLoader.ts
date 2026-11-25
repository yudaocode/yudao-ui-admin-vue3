// 来源说明（代码与数据分开记）：
// - 地图组件（widgetChinaMap、widgetBarMap、widgetLineMap、widgetAirBubbleMap、widgetGlobalMap）的代码来自 AJ-Report，
//   按 Apache-2.0 移植改写
// - 地图数据（中国 china.json、世界 world.json、34 个省级 province/*.json，共 36 份）继承自 ECharts 4.9.0 随源码发布的地图数据：
//   https://github.com/apache/echarts/tree/4.9.0/map/json 。世界、省级由 AJ-Report 拷贝而来（ECharts 5 起不再附带地图数据），
//   中国地图是宿主 @/assets 下的同源文件；不要替换或重新生成。当前项目使用的 ECharts 6 不带任何地图数据，与这里的数据不是同一来源。
//   ECharts 的 Apache-2.0 是代码许可，地图数据的许可与合规单独确认（迁移计划 LIC.03）
//
// 地图数据按需加载：每个地图 JSON 是独立 chunk，首次用到时才下载。
// - 中国地图：用宿主的 @/assets/map/json/china.json，注册名与宿主 CRM、商城页面相同，都是 'china'；
//   两边数据相同，谁先注册都一样。ECharts 对名为 'china' 的地图自带南海诸岛、钓鱼岛、标签偏移三项修正。
// - 省级、世界地图：宿主没有，仍用本目录下的数据，以 'ajreport:' 前缀注册，避免与宿主其他页面注册的地图重名。
import echarts from '@/plugins/echarts'

/** registerMap 接受的地图数据（GeoJSON 或 SVG） */
type MapData = Parameters<typeof echarts.registerMap>[1]

/** 中国地图：宿主的数据与注册名 */
const CHINA = 'china'
// JSON 里的坐标是 UTF8Encoding 压缩字符串，与 GeoJSON 类型对不上，由 registerMap 解码
const loadHostChina = () =>
  import('@/assets/map/json/china.json').then((m) => m.default as unknown as MapData)

// mapName 配置项取值（world、中文省名） -> 本目录下的文件名（不含 .json）
const MAP_FILES: Record<string, string> = {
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

// 懒加载：键形如 './province/anhui.json'
const mapModules = import.meta.glob<MapData>(['./world.json', './province/*.json'], {
  import: 'default'
})

// 并发去重：同一地图正在加载时复用同一个 Promise
const pending: Record<string, Promise<string>> = {}

/** 地图在 ECharts 中的注册名 */
export function mapName(name: string): string {
  return name === CHINA ? CHINA : 'ajreport:' + name
}

/**
 * 确保地图已注册，返回注册名。
 * @param name mapName 配置项取值，如 'world'、'china'、'安徽'
 */
export async function loadMap(name: string): Promise<string> {
  const registered = mapName(name)
  if (echarts.getMap(registered)) {
    return registered
  }
  const file = Object.prototype.hasOwnProperty.call(MAP_FILES, name) ? MAP_FILES[name] : undefined
  const loader = name === CHINA ? loadHostChina : file && mapModules['./' + file + '.json']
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
