import request from '@/config/axios'

/** 菜单列表 Request VO */
export interface MenuListReqVO {
  name?: string // 菜单名称，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举
}

/** 菜单创建/修改 Request VO */
export interface MenuSaveReqVO {
  id?: number // 菜单编号
  name: string // 菜单名称
  permission?: string // 权限标识，仅菜单类型为按钮时，才需要传递
  type: number // 类型，参见 MenuTypeEnum 枚举
  sort: number // 显示顺序
  parentId: number // 父菜单 ID
  path?: string // 路由地址，仅菜单类型为菜单或者目录时，才需要传
  icon?: string // 菜单图标，仅菜单类型为菜单或者目录时，才需要传
  component?: string // 组件路径，仅菜单类型为菜单时，才需要传
  componentName?: string // 组件名
  status: number // 状态，参见 CommonStatusEnum 枚举
  visible?: boolean // 是否可见
  keepAlive?: boolean // 是否缓存
  alwaysShow?: boolean // 是否总是显示
}

/** 菜单信息 Response VO */
export interface MenuRespVO {
  id: number // 菜单编号
  name: string // 菜单名称
  permission?: string // 权限标识，仅菜单类型为按钮时，才需要传递
  type: number // 类型，参见 MenuTypeEnum 枚举
  sort: number // 显示顺序
  parentId: number // 父菜单 ID
  path?: string // 路由地址，仅菜单类型为菜单或者目录时，才需要传
  icon?: string // 菜单图标，仅菜单类型为菜单或者目录时，才需要传
  component?: string // 组件路径，仅菜单类型为菜单时，才需要传
  componentName?: string // 组件名
  status: number // 状态，参见 CommonStatusEnum 枚举
  visible?: boolean // 是否可见
  keepAlive?: boolean // 是否缓存
  alwaysShow?: boolean // 是否总是显示
  createTime: Date // 创建时间
  children?: MenuRespVO[] // 子菜单，前端构树使用
}

/** 菜单精简信息 Response VO */
export interface MenuSimpleRespVO {
  id: number // 菜单编号
  name: string // 菜单名称
  parentId: number // 父菜单 ID
  type: number // 类型，参见 MenuTypeEnum 枚举
  children?: MenuSimpleRespVO[] // 子菜单，前端构树使用
}

/** 查询菜单精简列表 */
export const getSimpleMenuList = async () => {
  return await request.get<MenuSimpleRespVO[]>({ url: '/system/menu/simple-list' })
}

/** 查询菜单列表 */
export const getMenuList = async (params?: MenuListReqVO) => {
  return await request.get<MenuRespVO[]>({ url: '/system/menu/list', params })
}

/** 查询菜单 */
export const getMenu = async (id: number) => {
  return await request.get<MenuRespVO>({ url: '/system/menu/get?id=' + id })
}

/** 新增菜单 */
export const createMenu = async (data: MenuSaveReqVO) => {
  return await request.post<number>({ url: '/system/menu/create', data })
}

/** 更新菜单 */
export const updateMenu = async (data: MenuSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/menu/update', data })
}

/** 删除菜单 */
export const deleteMenu = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/menu/delete?id=' + id })
}
