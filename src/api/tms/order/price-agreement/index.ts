import request from '@/config/axios'

/** TMS 价格协议新增/修改 Request VO */
export interface TmsPriceAgreementSaveReqVO {
  id?: number // 编号
  name: string // 协议名称
  direction: number // 协议方向，参见 TmsFeeDirectionEnum 枚举
  partnerId: number // 往来对象编号
  effectiveStartDate: string // 生效开始日期
  effectiveEndDate: string // 生效结束日期
  remark?: string // 备注
  enable?: boolean // 保存后是否立即启用
  items: TmsPriceAgreementItemSaveReqVO[] // 协议明细
}

/** TMS 价格协议修改状态 Request VO */
export interface TmsPriceAgreementUpdateStatusReqVO {
  id: number // 编号
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** TMS 价格协议 Response VO */
export interface TmsPriceAgreementRespVO {
  id: number // 编号
  no: string // 协议编号
  name: string // 协议名称
  direction: number // 协议方向，参见 TmsFeeDirectionEnum 枚举
  partnerId: number // 往来对象编号
  partnerName: string // 往来对象名称
  effectiveStartDate: string // 生效开始日期
  effectiveEndDate: string // 生效结束日期
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  items?: TmsPriceAgreementItemRespVO[] // 协议明细
  createTime: Date // 创建时间
}

/** TMS 价格协议分页 Request VO */
export interface TmsPriceAgreementPageReqVO extends PageParam {
  direction?: number // 协议方向，参见 TmsFeeDirectionEnum 枚举
  no?: string // 协议编号
  name?: string // 协议名称
  partnerId?: number // 往来对象编号
  status?: number // 状态，参见 CommonStatusEnum 枚举
  effectiveDate?: string[] // 生效日期
}

/** TMS 价格试算 Request VO */
export interface TmsPriceCalculateReqVO {
  direction: number // 协议方向，参见 TmsFeeDirectionEnum 枚举
  partnerId: number // 往来对象编号
  bizDate: string // 计价日期
  startAreaId?: number // 始发地区编号
  endAreaId?: number // 目的地区编号
  goodsType?: number // 货物类型
  vehicleType?: number // 车型，字典 tms_vehicle_type
  weight?: number // 重量，单位：吨
  volume?: number // 体积，单位：方
  count?: number // 件数
}

/** TMS 价格试算 Response VO */
export interface TmsPriceCalculateRespVO {
  price: number // 金额，单位：分
  agreementId: number // 协议编号
  agreementNo: string // 协议单号
  itemId: number // 协议明细编号
  priceType: number // 计价方式，参见 TmsPriceTypeEnum 枚举
  unitPrice: number // 单价，单位：分
  formula?: string // 计算公式
}

/** TMS 价格协议明细 Request VO */
export interface TmsPriceAgreementItemSaveReqVO {
  id?: number // 编号
  sort?: number // 排序
  startAreaId?: number // 始发地区编号
  endAreaId?: number // 目的地区编号
  goodsType?: number // 货物类型，字典 tms_goods_type
  vehicleType?: number // 车型，字典 tms_vehicle_type
  priceType: number // 计价方式，参见 TmsPriceTypeEnum 枚举
  measureMin: number // 阶梯下限，包含
  measureMax?: number // 阶梯上限
  unitPrice: number // 单价，单位：分
}

/** TMS 价格协议明细 Response VO */
export interface TmsPriceAgreementItemRespVO {
  id: number // 编号
  sort: number // 排序
  startAreaId?: number // 始发地区编号
  startAreaName?: string // 始发地区名称
  endAreaId?: number // 目的地区编号
  endAreaName?: string // 目的地区名称
  goodsType?: number // 货物类型，字典 tms_goods_type
  vehicleType?: number // 车型，字典 tms_vehicle_type
  priceType: number // 计价方式，参见 TmsPriceTypeEnum 枚举
  measureMin: number // 阶梯下限
  measureMax?: number // 阶梯上限
  unitPrice: number // 单价，单位：分
}

/** 新增价格协议 */
export const createPriceAgreement = async (data: TmsPriceAgreementSaveReqVO) => {
  return await request.post<number>({ url: '/tms/price-agreement/create', data })
}

/** 更新价格协议 */
export const updatePriceAgreement = async (data: TmsPriceAgreementSaveReqVO) => {
  return await request.put<boolean>({ url: '/tms/price-agreement/update', data })
}

/** 更新价格协议状态 */
export const updatePriceAgreementStatus = async (data: TmsPriceAgreementUpdateStatusReqVO) => {
  return await request.put<boolean>({ url: '/tms/price-agreement/update-status', data })
}

/** 删除价格协议 */
export const deletePriceAgreement = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/price-agreement/delete', params: { id } })
}

/** 查询价格协议 */
export const getPriceAgreement = async (id: number) => {
  return await request.get<TmsPriceAgreementRespVO | null>({
    url: '/tms/price-agreement/get',
    params: { id }
  })
}

/** 查询价格协议分页 */
export const getPriceAgreementPage = async (params: TmsPriceAgreementPageReqVO) => {
  return await request.get<PageResult<TmsPriceAgreementRespVO>>({
    url: '/tms/price-agreement/page',
    params
  })
}

/** 试算价格 */
export const calculatePrice = async (data: TmsPriceCalculateReqVO) => {
  return await request.post<TmsPriceCalculateRespVO>({
    url: '/tms/price-agreement/calculate',
    data
  })
}

/** 按派车单试算应付 */
export const calculatePriceByTrip = async (tripId: number) => {
  return await request.get<TmsPriceCalculateRespVO>({
    url: '/tms/price-agreement/calculate-by-trip',
    params: { tripId }
  })
}

/** 导出价格协议 Excel */
export const exportPriceAgreement = async (params: TmsPriceAgreementPageReqVO) => {
  return await request.download<Blob>({ url: '/tms/price-agreement/export-excel', params })
}
