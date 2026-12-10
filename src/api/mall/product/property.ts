import request from '@/config/axios'

/** 属性项新增/更新 Request VO */
export interface ProductPropertySaveReqVO {
  id?: number // 主键
  name: string // 名称
  remark?: string // 备注
}

/** 属性项 Response VO */
export interface ProductPropertyRespVO {
  id: number // 编号
  name: string // 名称
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 属性项 Request VO */
export interface ProductPropertyPageReqVO extends PageParam {
  name?: string // 名称
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** 商品属性值分页 Request VO */
export interface ProductPropertyValuePageReqVO extends PageParam {
  propertyId?: number // 属性项的编号
  name?: string // 名称
  status?: number // 状态
}

/** 商品属性值 Response VO */
export interface ProductPropertyValueRespVO {
  id?: number // 主键
  propertyId: number // 属性项的编号
  name: string // 名称
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 商品属性值新增/更新 Request VO */
export interface ProductPropertyValueSaveReqVO {
  id?: number // 主键
  propertyId: number // 属性项的编号
  name: string // 名称
  remark?: string // 备注
}

/** 新增属性项 */
export const createProperty = async (data: ProductPropertySaveReqVO) => {
  return await request.post<number>({ url: '/product/property/create', data })
}

/** 更新属性项 */
export const updateProperty = async (data: ProductPropertySaveReqVO) => {
  return await request.put<boolean>({ url: '/product/property/update', data })
}

/** 删除属性项 */
export const deleteProperty = async (id: number) => {
  return await request.delete<boolean>({ url: '/product/property/delete?id=' + id })
}

/** 查询属性项 */
export const getProperty = async (id: number) => {
  return await request.get<ProductPropertyRespVO>({ url: '/product/property/get?id=' + id })
}

/** 查询属性项分页 */
export const getPropertyPage = async (params: ProductPropertyPageReqVO) => {
  return await request.get<PageResult<ProductPropertyRespVO[]>>({
    url: '/product/property/page',
    params
  })
}

/** 查询属性项精简列表 */
export const getSimplePropertyList = async () => {
  return await request.get<ProductPropertyRespVO[]>({ url: '/product/property/simple-list' })
}

/** 查询属性值分页 */
export const getPropertyValuePage = async (params: ProductPropertyValuePageReqVO) => {
  return await request.get<PageResult<ProductPropertyValueRespVO[]>>({
    url: '/product/property/value/page',
    params
  })
}

/** 查询属性值 */
export const getPropertyValue = async (id: number) => {
  return await request.get<ProductPropertyValueRespVO>({
    url: '/product/property/value/get?id=' + id
  })
}

/** 新增属性值 */
export const createPropertyValue = async (data: ProductPropertyValueSaveReqVO) => {
  return await request.post<number>({ url: '/product/property/value/create', data })
}

/** 更新属性值 */
export const updatePropertyValue = async (data: ProductPropertyValueSaveReqVO) => {
  return await request.put<boolean>({ url: '/product/property/value/update', data })
}

/** 删除属性值 */
export const deletePropertyValue = async (id: number) => {
  return await request.delete<boolean>({ url: '/product/property/value/delete?id=' + id })
}

/** 查询属性值精简列表 */
export const getSimplePropertyValueList = (
  propertyId: number
): Promise<ProductPropertyValueRespVO[]> => {
  return request.get<ProductPropertyValueRespVO[]>({
    url: '/product/property/value/simple-list',
    params: { propertyId }
  })
}
