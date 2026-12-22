<!-- 企业云盘页 -->
<script setup lang="ts">
import type { OaFileNodeRespVO } from '@/api/oa/file/node'
import type { FormInstance } from 'element-plus'

import {
  DICT_TYPE,
  OA_FILE_CATEGORY,
  OA_FILE_NODE_TYPE,
  OA_FILE_PARENT_ID_ROOT,
  OA_FILE_PERMISSION_LEVEL,
  OA_FILE_SCOPE
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import {
  deleteFileNode,
  getFileNode,
  getFileNodePage,
  recycleFileNode,
  restoreFileNode
} from '@/api/oa/file/node'
import { createFileFavorite, deleteFileFavorite } from '@/api/oa/file/favorite'
import { useUserStore } from '@/store/modules/user'
import { formatFileSize, getFileIcon } from '@/utils/file'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { OA_FILE_SCOPE_OPTIONS } from '@/views/oa/utils'

import { downloadFileFromBlobPart } from '@/utils/download'

import OaFileNodeForm from './modules/oa-file-node-form.vue'
import OaFilePreview from './modules/oa-file-preview.vue'
import OaFilePermissionList from './modules/oa-file-permission-list.vue'
import OaFileStorage from './modules/oa-file-storage.vue'
import OaFileUpload from './modules/oa-file-upload.vue'

defineOptions({ name: 'OaFile' })

// 分类图标只负责展示，分类名称与取值由字典维护。
const fileCategoryIcons: Record<number, string> = {
  [OA_FILE_CATEGORY.ALL]: 'ep:files',
  [OA_FILE_CATEGORY.IMAGE]: 'ep:picture',
  [OA_FILE_CATEGORY.DOCUMENT]: 'ep:document',
  [OA_FILE_CATEGORY.VIDEO]: 'ep:video-camera',
  [OA_FILE_CATEGORY.AUDIO]: 'ep:headset',
  [OA_FILE_CATEGORY.ARCHIVE]: 'ep:box',
  [OA_FILE_CATEGORY.OTHER]: 'ep:more-filled'
}

const message = useMessage() // 消息提示
const { t } = useI18n()
const userStore = useUserStore() // 当前用户
const loading = ref(false) // 列表加载中
const list = ref<OaFileNodeRespVO[]>([]) // 文件列表
const total = ref(0) // 总数
const storageRef = ref<InstanceType<typeof OaFileStorage>>() // 云盘概览 Ref
const formRef = ref<InstanceType<typeof OaFileNodeForm>>() // 节点表单
const previewRef = ref<InstanceType<typeof OaFilePreview>>() // 文件预览 Ref
const permissionRef = ref<InstanceType<typeof OaFilePermissionList>>() // 共享列表
const scope = ref<string>(OA_FILE_SCOPE.MY) // 当前文件范围
const currentParentId = ref<number>(OA_FILE_PARENT_ID_ROOT) // 当前目录
const currentLevel = ref<number>(OA_FILE_PERMISSION_LEVEL.MANAGE) // 当前目录权限
const paths = ref([
  {
    id: OA_FILE_PARENT_ID_ROOT as number,
    name: '我的文件',
    level: OA_FILE_PERMISSION_LEVEL.MANAGE as number
  }
]) // 面包屑
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined as string | undefined,
  category: undefined as number | undefined,
  createTime: [] as string[]
})
const queryFormRef = ref<FormInstance>() // 查询表单
const canCreate = computed(
  () =>
    scope.value !== OA_FILE_SCOPE.RECYCLE &&
    !queryParams.category &&
    (currentParentId.value !== OA_FILE_PARENT_ID_ROOT
      ? currentLevel.value >= OA_FILE_PERMISSION_LEVEL.EDIT
      : scope.value === OA_FILE_SCOPE.MY)
)

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    // 搜索或根目录收藏查询跨目录展示，否则只查询当前目录
    const parentId =
      queryParams.name ||
      queryParams.category ||
      queryParams.createTime?.length ||
      (scope.value === OA_FILE_SCOPE.FAVORITE && currentParentId.value === OA_FILE_PARENT_ID_ROOT)
        ? undefined
        : currentParentId.value
    const data = await getFileNodePage({ ...queryParams, scope: scope.value, parentId })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 打开共享设置 */
function openPermissionForm(id: number) {
  permissionRef.value?.open(id)
}

/** 操作成功后刷新列表与概览 */
async function handleSuccess() {
  await Promise.all([handleRefresh(), storageRef.value?.getStorage()])
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 切换文件范围 */
function handleScope(value: string) {
  scope.value = value
  currentParentId.value = OA_FILE_PARENT_ID_ROOT
  currentLevel.value =
    value === OA_FILE_SCOPE.MY ? OA_FILE_PERMISSION_LEVEL.MANAGE : OA_FILE_PERMISSION_LEVEL.READ
  paths.value = [
    {
      id: OA_FILE_PARENT_ID_ROOT,
      name: OA_FILE_SCOPE_OPTIONS.find((item) => item.value === value)!.label,
      level: currentLevel.value
    }
  ]
  queryParams.category = undefined
  handleReset()
}

/** 切换分类 */
function handleCategory(value: number) {
  queryParams.category = value || undefined
  handleQuery()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  queryParams.category = undefined
  handleQuery()
}

/** 新建、重命名、移动或复制文件 */
function handleForm(type: string, row?: OaFileNodeRespVO) {
  formRef.value?.open(type, row?.parentId ?? currentParentId.value, row)
}

/** 打开文件或目录 */
function handleOpen(row: OaFileNodeRespVO) {
  if (row.type === OA_FILE_NODE_TYPE.FILE) {
    previewRef.value?.open(row)
    return
  }
  currentParentId.value = row.id!
  currentLevel.value = row.level || OA_FILE_PERMISSION_LEVEL.READ
  paths.value.push({
    id: row.id!,
    name: row.name,
    level: currentLevel.value
  })
  queryParams.name = undefined
  queryParams.category = undefined
  queryParams.createTime = []
  handleQuery()
}

/** 返回上级目录 */
function handlePath(index: number) {
  // 还原目标目录的路径及权限
  paths.value = paths.value.slice(0, index + 1)
  currentParentId.value = paths.value[index].id
  currentLevel.value = paths.value[index].level
  handleReset()
}

/** 判断本人节点 */
function isOwner(row: OaFileNodeRespVO) {
  return row.creator === String(userStore.getUser.id)
}

/** 执行更多操作 */
function handleCommand(command: string, row: OaFileNodeRespVO) {
  switch (command) {
    case 'favorite':
      handleFavorite(row)
      break
    case 'rename':
    case 'move':
    case 'copy':
      handleForm(command, row)
      break
    case 'recycle':
      return handleRecycle(row)
  }
}

/** 获得授权地址后按云盘当前名称下载文件 */
async function handleDownload(row: OaFileNodeRespVO) {
  if ((row.level || 0) < OA_FILE_PERMISSION_LEVEL.DOWNLOAD) {
    message.warning('当前仅具有查看文件信息的权限')
    return
  }
  const data = await getFileNode(row.id!)
  if (!data.url) {
    message.warning('当前文件不可下载')
    return
  }
  try {
    const response = await fetch(data.url)
    if (!response.ok) {
      message.error('文件下载失败，请重试')
      return
    }
    downloadFileFromBlobPart({ fileName: data.name, source: await response.blob() })
  } catch {
    message.error('文件下载失败，请重试')
  }
}

/** 收藏或取消收藏 */
async function handleFavorite(row: OaFileNodeRespVO) {
  if (row.favorite) {
    await deleteFileFavorite(row.id!)
  } else {
    await createFileFavorite(row.id!)
  }
  await handleSuccess()
}

/** 移入回收站 */
async function handleRecycle(row: OaFileNodeRespVO) {
  try {
    // 移入回收站的二次确认
    await message.delConfirm('是否将“' + row.name + '”移入回收站？')
  } catch {
    return
  }
  // 发起回收并刷新列表与概览
  await recycleFileNode(row.id!)
  message.success('已移入回收站')
  await handleSuccess()
}

/** 恢复节点 */
async function handleRestore(row: OaFileNodeRespVO) {
  await restoreFileNode(row.id!)
  message.success('恢复成功')
  await handleSuccess()
}

/** 彻底删除业务记录 */
async function handleDelete(row: OaFileNodeRespVO) {
  try {
    // 彻底删除的二次确认
    await message.delConfirm('彻底删除“' + row.name + '”及其全部子文件后将无法恢复，是否继续？')
  } catch {
    return
  }
  // 发起删除并刷新列表与概览
  await deleteFileNode(row.id!)
  message.success(t('common.delSuccess'))
  await handleSuccess()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【办公】企业云盘" url="https://doc.iocoder.cn/oa/file/" />
  <!-- 云盘概览，独立于列表筛选 -->
  <OaFileStorage ref="storageRef" />
  <div class="flex items-start gap-20px">
    <!-- 左侧文件导航与分类 -->
    <ContentWrap class="w-210px shrink-0">
      <div class="mb-12px font-bold">企业云盘</div>
      <div class="flex flex-col gap-4px">
        <ElButton
          v-for="item in OA_FILE_SCOPE_OPTIONS"
          :key="item.value"
          class="!ml-0 !justify-start"
          :type="scope === item.value ? 'primary' : 'default'"
          text
          @click="handleScope(item.value)"
        >
          <Icon :icon="item.icon" class="mr-8px" />{{ item.label }}
        </ElButton>
      </div>
      <ElDivider />
      <div class="mb-8px text-13px text-gray-500">文件分类</div>
      <div class="flex flex-col gap-4px">
        <ElButton
          v-for="item in getIntDictOptions(DICT_TYPE.OA_FILE_CATEGORY)"
          :key="item.value"
          class="!ml-0 !justify-start"
          :type="
            (queryParams.category || OA_FILE_CATEGORY.ALL) === item.value ? 'primary' : 'default'
          "
          text
          @click="handleCategory(item.value)"
        >
          <Icon :icon="fileCategoryIcons[item.value]" class="mr-8px" />{{ item.label }}
        </ElButton>
      </div>
    </ContentWrap>

    <div class="min-w-0 flex-1">
      <!-- 查询与操作 -->
      <ContentWrap>
        <ElForm
          ref="queryFormRef"
          :model="queryParams"
          :inline="true"
          label-width="68px"
          class="-mb-15px"
        >
          <ElFormItem label="名称" prop="name">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入名称"
              clearable
              class="!w-240px"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="类型" prop="category">
            <ElSelect
              v-model="queryParams.category"
              placeholder="请选择类型"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="item in getIntDictOptions(DICT_TYPE.OA_FILE_CATEGORY).filter(
                  (item) => item.value !== OA_FILE_CATEGORY.ALL
                )"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="创建时间" prop="createTime">
            <ElDatePicker
              v-model="queryParams.createTime"
              value-format="YYYY-MM-DD HH:mm:ss"
              type="datetimerange"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem>
            <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
            <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
            <ElButton
              v-if="canCreate"
              v-hasPermi="['oa:file:create']"
              type="primary"
              plain
              @click="handleForm('create')"
            >
              <Icon icon="ep:folder-add" /> 新建文件夹
            </ElButton>
            <OaFileUpload
              v-if="canCreate"
              v-hasPermi="['oa:file:create']"
              :parent-id="currentParentId"
              class="ml-12px flex items-center"
              @success="handleSuccess"
            />
          </ElFormItem>
        </ElForm>
      </ContentWrap>

      <!-- 文件列表与目录面包屑 -->
      <ContentWrap>
        <ElBreadcrumb separator="/" class="mb-20px">
          <ElBreadcrumbItem v-for="(item, index) in paths" :key="item.id">
            <ElLink :underline="false" @click="handlePath(index)">{{ item.name }}</ElLink>
          </ElBreadcrumbItem>
        </ElBreadcrumb>
        <ElTable v-loading="loading" :data="list" row-key="id">
          <ElTableColumn label="名称" min-width="240" show-overflow-tooltip>
            <template #default="{ row }">
              <div class="flex items-center gap-8px">
                <Icon
                  :icon="
                    row.type === OA_FILE_NODE_TYPE.FOLDER ? 'ep:folder' : getFileIcon(row.name)
                  "
                />
                <ElLink
                  v-if="scope !== OA_FILE_SCOPE.RECYCLE"
                  type="primary"
                  :underline="false"
                  @click="handleOpen(row)"
                >
                  {{ row.name }}
                </ElLink>
                <span v-else>{{ row.name }}</span>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn label="大小" width="110">
            <template #default="{ row }">
              {{ row.type === OA_FILE_NODE_TYPE.FILE ? formatFileSize(row.size) : '' }}
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="创建时间"
            prop="createTime"
            :formatter="dateTimeColumnFormatter"
            width="180"
          />
          <ElTableColumn label="操作" align="center" width="180" fixed="right">
            <template #default="{ row }">
              <div class="flex items-center justify-center gap-12px [&_.el-button]:!ml-0">
                <template v-if="scope === OA_FILE_SCOPE.RECYCLE">
                  <ElButton
                    v-hasPermi="['oa:file:delete']"
                    link
                    type="primary"
                    @click="handleRestore(row)"
                  >
                    恢复
                  </ElButton>
                  <ElButton
                    v-hasPermi="['oa:file:delete']"
                    link
                    type="danger"
                    @click="handleDelete(row)"
                  >
                    彻底删除
                  </ElButton>
                </template>
                <template v-else>
                  <ElButton
                    v-if="
                      row.type === OA_FILE_NODE_TYPE.FILE &&
                      row.level >= OA_FILE_PERMISSION_LEVEL.DOWNLOAD
                    "
                    link
                    type="primary"
                    @click="handleDownload(row)"
                  >
                    下载
                  </ElButton>
                  <ElButton
                    v-if="
                      row.level >= OA_FILE_PERMISSION_LEVEL.MANAGE && checkPermi(['oa:file:share'])
                    "
                    link
                    type="primary"
                    @click="openPermissionForm(row.id)"
                  >
                    共享
                  </ElButton>
                  <ElDropdown
                    trigger="click"
                    class="flex items-center"
                    @command="(command) => handleCommand(command, row)"
                  >
                    <ElButton link type="primary">更多</ElButton>
                    <template #dropdown>
                      <ElDropdownMenu>
                        <ElDropdownItem command="favorite">
                          {{ row.favorite ? '取消收藏' : '收藏' }}
                        </ElDropdownItem>
                        <ElDropdownItem
                          v-if="
                            row.level >= OA_FILE_PERMISSION_LEVEL.EDIT &&
                            checkPermi(['oa:file:update'])
                          "
                          command="rename"
                        >
                          重命名
                        </ElDropdownItem>
                        <ElDropdownItem
                          v-if="
                            row.level >= OA_FILE_PERMISSION_LEVEL.DOWNLOAD &&
                            checkPermi(['oa:file:create'])
                          "
                          command="copy"
                        >
                          复制
                        </ElDropdownItem>
                        <ElDropdownItem
                          v-if="isOwner(row) && checkPermi(['oa:file:update'])"
                          command="move"
                        >
                          移动
                        </ElDropdownItem>
                        <ElDropdownItem
                          v-if="isOwner(row) && checkPermi(['oa:file:delete'])"
                          command="recycle"
                          divided
                          class="!text-[var(--el-color-danger)]"
                        >
                          删除
                        </ElDropdownItem>
                      </ElDropdownMenu>
                    </template>
                  </ElDropdown>
                </template>
              </div>
            </template>
          </ElTableColumn>
        </ElTable>
        <Pagination
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="handleRefresh"
        />
      </ContentWrap>
    </div>

    <!-- 文件预览、新增、重命名、移动及共享弹窗 -->
    <OaFilePreview ref="previewRef" />
    <OaFileNodeForm ref="formRef" @success="handleSuccess" />
    <OaFilePermissionList ref="permissionRef" @success="handleSuccess" />
  </div>
</template>
