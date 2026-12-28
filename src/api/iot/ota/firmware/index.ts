import request from '@/config/axios'

/** IoT OTA 固件分页 Request VO */
export interface IotOtaFirmwarePageReqVO extends PageParam {
  name?: string // 固件名称
  productId?: number // 产品编号
  createTime?: string[] // 创建时间
}

/** IoT OTA 固件创建 Request VO */
export interface IotOtaFirmwareCreateReqVO {
  name: string // 固件名称
  description?: string // 固件描述
  version: string // 版本号
  productId: number // 产品编号
  fileUrl: string // 固件文件 URL
}

/** IoT OTA 固件更新 Request VO */
export interface IotOtaFirmwareUpdateReqVO {
  id: number // 固件编号
  name?: string // 固件名称
  description?: string // 固件描述
}

/** IoT OTA 固件 Response VO */
export interface IotOtaFirmwareRespVO {
  id: number // 固件编号
  name: string // 固件名称
  description?: string // 固件描述
  version: string // 版本号
  productId: number // 产品编号
  productName: string // 产品名称
  fileUrl: string // 固件文件 URL
  fileSize: number // 固件文件大小
  fileDigestAlgorithm?: string // 固件文件签名算法
  fileDigestValue?: string // 固件文件签名结果
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** 查询 OTA 固件分页 */
export const getOtaFirmwarePage = async (params: IotOtaFirmwarePageReqVO) => {
  return await request.get<PageResult<IotOtaFirmwareRespVO>>({
    url: `/iot/ota/firmware/page`,
    params
  })
}

/** 查询 OTA 固件 */
export const getOtaFirmware = async (id: number) => {
  return await request.get<IotOtaFirmwareRespVO | null>({ url: `/iot/ota/firmware/get?id=` + id })
}

/** 新增 OTA 固件 */
export const createOtaFirmware = async (data: IotOtaFirmwareCreateReqVO) => {
  return await request.post<number>({ url: `/iot/ota/firmware/create`, data })
}

/** 更新 OTA 固件 */
export const updateOtaFirmware = async (data: IotOtaFirmwareUpdateReqVO) => {
  return await request.put<boolean>({ url: `/iot/ota/firmware/update`, data })
}

/** 删除 OTA 固件 */
export const deleteOtaFirmware = async (id: number) => {
  return await request.delete<boolean>({ url: `/iot/ota/firmware/delete?id=` + id })
}
