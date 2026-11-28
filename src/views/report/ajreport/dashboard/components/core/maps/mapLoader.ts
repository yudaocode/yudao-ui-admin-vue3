// 来源说明（代码与数据分开记）：
// - 地图组件（widgetChinaMap、widgetBarMap、widgetLineMap、widgetAirBubbleMap、widgetGlobalMap）的代码来自 AJ-Report，
//   按 Apache-2.0 移植改写
// - 地图数据（本目录 36 份，由业务导入，不随 ECharts 发布；ECharts 运行时 6.1.0 只提供 registerMap，不带任何地图数据）：
//   - 全国 china.json、34 个省级 province/*.json：国家地理信息公共服务平台（天地图）公开行政区划数据，下载日期 2026-11-25；
//     保留官方边界几何（含「境界线」MultiLineString），台湾省（710000）按中国的省级行政区收录，属性统一为
//     name / fullName / adcode / cp（部分含 gb）
//   - 例外：澳门 province/aomen.json 用阿里云 DataV GeoAtlas 820000_full.json（天地图只有特别行政区整块轮廓），保留 8 个堂区/分区
//   - 广东 province/guangdong.json 末尾的东莞市（441900）、中山市（442000）：天地图市级数据不收录不设区的地级市，
//     由同一来源派生——全国图「广东」省级轮廓减去 19 个地级市的并集，按市政府驻地（geoCoord.ts）归属，
//     没有引入其他数据（两份数据的公共边界顶点一致，求差无碎片）；生成脚本与报告见交付记录 mapgen/
//   - 世界 world.json：Natural Earth 5.1.1 中国视角（China POV）版本，246 个要素，台湾岛在 China 内、不单列；
//     由 10m 源文件缩减到图表精度
//   不要另选数据或重新生成；来源、许可与审图结论记在迁移计划 LIC.03
//
// 地图数据按需加载：每个地图 JSON 是独立 chunk，首次用到时才下载。
// - 全部以 'ajreport:' 前缀注册，与宿主 CRM、商城页面注册的 'china'（@/assets 下的旧全国图）互不覆盖；
//   mapName 配置项取值为 'china'、'world' 和全国图 china.json 里的省级区域名（如 '安徽'、'台湾省'）
// - ECharts 只对注册名恰好为 'china' 的地图做南海诸岛 inset、钓鱼岛、标签偏移三项修正（ECharts 4 时代的合成数据）；
//   AJ 全国图注册名是 'ajreport:china'，这些修正都不生效，南海诸岛、断续线按天地图原边界绘制，避免与合成 inset 混用
// - 南海诸岛小图（鹰眼，见 loadChinaSouthSeaMaps）：不引入新数据，把同一份天地图 china.json 按要素拆成两张图分别注册——
//   主图 'ajreport:china#main' 去掉南海断续线（adcode 990000）和整体位于北纬 18.1° 以南的岛礁多边形，
//   小图 'ajreport:china#south-sea' 只含这两部分；几何坐标原样，不简化、不改边界
import echarts from '@/plugins/echarts'

/** registerMap 接受的地图数据（GeoJSON 或 SVG） */
type MapData = Parameters<typeof echarts.registerMap>[1]

// mapName 配置项取值（china、world、全国图的省级区域名） -> 本目录下的文件名（不含 .json）
const MAP_FILES: Record<string, string> = {
  china: 'china',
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
  台湾省: 'province/taiwan',
  天津: 'province/tianjin',
  香港: 'province/xianggang',
  新疆: 'province/xinjiang',
  西藏: 'province/xizang',
  云南: 'province/yunnan',
  浙江: 'province/zhejiang'
}

// 懒加载：键形如 './province/anhui.json'
const mapModules = import.meta.glob<MapData>(
  ['./china.json', './world.json', './province/*.json'],
  { import: 'default' }
)

// 并发去重：同一地图正在加载时复用同一个 Promise
const pending: Record<string, Promise<string>> = {}

/** 地图在 ECharts 中的注册名 */
export function mapName(name: string): string {
  return 'ajreport:' + name
}

/**
 * 天地图数据里的境界线（如南海断续线等，MultiLineString）的区域名，全国图和部分省级图都有。
 * 按官方原样绘制，但不是行政区：不显示标签、不响应鼠标，用 {@link boundaryRegion} 配置
 */
export const BOUNDARY_NAME = '境界线'

/** 境界线的区域配置：geo 组件放进 regions，map 系列追加到 data 末尾（map 系列的区域样式取 data 项） */
export function boundaryRegion() {
  return { name: BOUNDARY_NAME, silent: true, label: { show: false }, tooltip: { show: false } }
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
  const loader = file && mapModules['./' + file + '.json']
  if (!loader) {
    throw new Error('未知的地图：' + name)
  }
  if (!pending[name]) {
    pending[name] = loader()
      .then((geoJson) => {
        // 只注册一次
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

// ========== 南海诸岛小图（鹰眼） ==========

/** 南海断续线在天地图全国图里的 adcode */
const SOUTH_SEA_LINE_ADCODE = '990000'
/** 整体位于这条纬线以南的岛礁多边形归入小图：海南岛本岛最南约北纬 18.16°，留在主图 */
const SOUTH_SEA_MAX_LAT = 18.1
/** 小图的显示范围（经纬度）：含全部断续线和南海诸岛 */
export const SOUTH_SEA_BOUNDING_COORDS: [number, number][] = [
  [106.5, 25],
  [123.5, 2.5]
]

/** 一组坐标（任意嵌套）的最大纬度 */
const maxLatOf = (coords: any): number =>
  typeof coords[0] === 'number'
    ? coords[1]
    : coords.reduce((max: number, item: any) => Math.max(max, maxLatOf(item)), -90)

/** 南海诸岛小图的两个注册名 */
export interface ChinaSouthSeaMaps {
  main: string
  southSea: string
}

let southSeaPending: Promise<ChinaSouthSeaMaps> | undefined

/**
 * 确保主图与南海诸岛小图都已注册，返回两个注册名。
 * 由全国图 china.json 运行时拆分（见文件头），区域名不变，主图的 map 系列照常按省名对应数据
 */
export function loadChinaSouthSeaMaps(): Promise<ChinaSouthSeaMaps> {
  const names = { main: mapName('china#main'), southSea: mapName('china#south-sea') }
  if (echarts.getMap(names.main) && echarts.getMap(names.southSea)) {
    return Promise.resolve(names)
  }
  if (!southSeaPending) {
    southSeaPending = mapModules['./china.json']()
      .then((geoJson: any) => {
        const mainFeatures: any[] = []
        const southSeaFeatures: any[] = []
        for (const feature of geoJson.features) {
          const geometry = feature.geometry
          if (String(feature.properties?.adcode) === SOUTH_SEA_LINE_ADCODE) {
            southSeaFeatures.push(feature)
          } else if (geometry?.type === 'MultiPolygon') {
            const north = geometry.coordinates.filter((p) => maxLatOf(p) >= SOUTH_SEA_MAX_LAT)
            const south = geometry.coordinates.filter((p) => maxLatOf(p) < SOUTH_SEA_MAX_LAT)
            if (north.length) {
              mainFeatures.push({ ...feature, geometry: { ...geometry, coordinates: north } })
            }
            if (south.length) {
              southSeaFeatures.push({ ...feature, geometry: { ...geometry, coordinates: south } })
            }
          } else if (maxLatOf(geometry?.coordinates ?? [90]) < SOUTH_SEA_MAX_LAT) {
            southSeaFeatures.push(feature)
          } else {
            mainFeatures.push(feature)
          }
        }
        if (!echarts.getMap(names.main)) {
          echarts.registerMap(names.main, { ...geoJson, features: mainFeatures })
        }
        if (!echarts.getMap(names.southSea)) {
          echarts.registerMap(names.southSea, { ...geoJson, features: southSeaFeatures })
        }
        return names
      })
      .finally(() => {
        southSeaPending = undefined
      })
  }
  return southSeaPending
}
