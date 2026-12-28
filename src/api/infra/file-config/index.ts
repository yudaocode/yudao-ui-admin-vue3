import request from '@/config/axios'

/** 文件客户端配置 */
export interface FileClientConfig {
  basePath?: string // 基础路径
  host?: string // 主机地址
  port?: number // 主机端口
  username?: string // 用户名
  password?: string // 密码
  mode?: string // 连接模式
  endpoint?: string // 节点地址
  bucket?: string // 存储 bucket
  accessKey?: string // accessKey
  accessSecret?: string // accessSecret
  enablePathStyleAccess?: boolean // 是否 PathStyle 访问
  enablePublicAccess?: boolean // 是否公开访问
  region?: string // 区域
  domain?: string // 自定义域名
}

/** 文件配置分页 Request VO */
export interface FileConfigPageReqVO extends PageParam {
  name?: string // 配置名，模糊匹配
  storage?: number // 存储器，参见 FileStorageEnum 枚举
  createTime?: string[] // 创建时间
}

/** 文件配置创建/修改 Request VO */
export interface FileConfigSaveReqVO {
  id?: number // 编号
  name: string // 配置名
  storage: number // 存储器，参见 FileStorageEnum 枚举
  config: FileClientConfig // 存储配置
  remark?: string // 备注
}

/** 文件配置 Response VO */
export interface FileConfigRespVO {
  id: number // 编号
  name: string // 配置名
  storage: number // 存储器，参见 FileStorageEnum 枚举
  master: boolean // 是否为主配置
  config: FileClientConfig // 存储配置
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询文件配置分页 */
export const getFileConfigPage = async (params: FileConfigPageReqVO) => {
  return await request.get<PageResult<FileConfigRespVO>>({
    url: '/infra/file-config/page',
    params
  })
}

/** 查询文件配置 */
export const getFileConfig = async (id: number) => {
  return await request.get<FileConfigRespVO>({ url: '/infra/file-config/get?id=' + id })
}

/** 更新文件配置为主配置 */
export const updateFileConfigMaster = async (id: number) => {
  return await request.put<boolean>({ url: '/infra/file-config/update-master?id=' + id })
}

/** 新增文件配置 */
export const createFileConfig = async (data: FileConfigSaveReqVO) => {
  return await request.post<number>({ url: '/infra/file-config/create', data })
}

/** 更新文件配置 */
export const updateFileConfig = async (data: FileConfigSaveReqVO) => {
  return await request.put<boolean>({ url: '/infra/file-config/update', data, timeout: 300000 })
}

/** 按当前 S3 配置重建历史文件地址，返回更新条数 */
export const rebuildFileUrls = async (id: number) => {
  return await request.put<number>({
    url: '/infra/file-config/rebuild-urls',
    params: { id },
    timeout: 300000
  })
}

/** 删除文件配置 */
export const deleteFileConfig = async (id: number) => {
  return await request.delete<boolean>({ url: '/infra/file-config/delete?id=' + id })
}

/** 批量删除文件配置 */
export const deleteFileConfigList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/infra/file-config/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 测试文件配置 */
export const testFileConfig = async (id: number) => {
  return await request.get<string>({ url: '/infra/file-config/test?id=' + id })
}
