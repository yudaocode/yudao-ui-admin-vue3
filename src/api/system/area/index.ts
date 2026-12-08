import request from '@/config/axios'

/** 地区节点 Response VO */
export interface AreaNodeRespVO {
  id: number // 编号
  name: string // 名字
  children?: AreaNodeRespVO[] // 子节点
}

/** 获得地区树 */
export const getAreaTree = async () => {
  return await request.get<AreaNodeRespVO[]>({ url: '/system/area/tree' })
}

/** 获得 IP 对应的地区名 */
export const getAreaByIp = async (ip: string) => {
  return await request.get<string>({ url: '/system/area/get-by-ip?ip=' + ip })
}
