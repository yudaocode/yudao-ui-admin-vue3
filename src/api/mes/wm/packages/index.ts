import request from '@/config/axios'

/** MES 装箱单分页 Request VO */
export interface MesWmPackagePageReqVO extends PageParam {
  code?: string // 装箱单编号
  salesOrderCode?: string // 销售订单编号
  clientId?: number // 客户 ID
  parentId?: number // 父箱 ID
  inspectorUserId?: number // 检查员用户 ID
  status?: number // 单据状态
}

/** MES 装箱单新增/修改 Request VO */
export interface MesWmPackageSaveReqVO {
  id?: number // 编号
  code: string // 装箱单编号
  packageDate: number // 装箱日期
  salesOrderCode?: string // 销售订单编号
  invoiceCode?: string // 发票编号
  clientId?: number // 客户 ID
  length?: number // 箱长度
  width?: number // 箱宽度
  height?: number // 箱高度
  sizeUnitId?: number // 尺寸单位 ID
  netWeight?: number // 净重
  grossWeight?: number // 毛重
  weightUnitId?: number // 重量单位 ID
  inspectorUserId?: number // 检查员用户 ID
  remark?: string // 备注
}

/** MES 装箱单 Response VO */
export interface MesWmPackageRespVO {
  id: number // 编号
  code: string // 装箱单编号
  parentId?: number // 父箱 ID
  packageDate?: number // 装箱日期
  salesOrderCode?: string // 销售订单编号
  invoiceCode?: string // 发票编号
  clientId?: number // 客户 ID
  clientCode?: string // 客户编码
  clientName?: string // 客户名称
  clientNickname?: string // 客户简称
  length?: number // 箱长度
  width?: number // 箱宽度
  height?: number // 箱高度
  sizeUnitId?: number // 尺寸单位 ID
  sizeUnitName?: string // 尺寸单位名称
  netWeight?: number // 净重
  grossWeight?: number // 毛重
  weightUnitId?: number // 重量单位 ID
  weightUnitName?: string // 重量单位名称
  inspectorUserId?: number // 检查员用户 ID
  inspectorName?: string // 检查员姓名
  status: number // 状态
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 新增装箱单 */
export const createPackage = async (data: MesWmPackageSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/package/create', data })
}

/** 更新装箱单 */
export const updatePackage = async (data: MesWmPackageSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/package/update', data })
}

/** 删除装箱单 */
export const deletePackage = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/package/delete?id=' + id })
}

/** 查询装箱单 */
export const getPackage = async (id: number) => {
  return await request.get<MesWmPackageRespVO>({ url: '/mes/wm/package/get?id=' + id })
}

/** 查询装箱单分页 */
export const getPackagePage = async (params: MesWmPackagePageReqVO) => {
  return await request.get<PageResult<MesWmPackageRespVO[]>>({
    url: '/mes/wm/package/page',
    params
  })
}

/** 完成装箱单 */
export const finishPackage = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/package/finish?id=' + id })
}

/** 添加子箱 */
export const addChildPackage = async (parentId: number, childId: number) => {
  return await request.put<boolean>({
    url: '/mes/wm/package/add-child-package',
    params: { parentId, childId }
  })
}

/** 移除子箱 */
export const removeChildPackage = async (childId: number) => {
  return await request.put<boolean>({
    url: '/mes/wm/package/remove-child-package?childId=' + childId
  })
}
