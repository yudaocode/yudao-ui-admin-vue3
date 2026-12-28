<!-- 文件列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { FilePageReqVO, FileRespVO } from '@/api/infra/file'

import { useClipboard } from '@vueuse/core'

import { deleteFile, deleteFileList, getFilePage } from '@/api/infra/file'
import { FilePreviewDialog } from '@/components/file-preview'
import { dateTimeColumnFormatter } from '@/utils/date'
import { formatFileSize } from '@/utils/file'

import FileForm from './modules/form.vue'

defineOptions({ name: 'InfraFile' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<FileRespVO[]>([])
const queryParams = reactive<FilePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  type: undefined,
  path: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof FileForm>>()
const previewRef = ref<InstanceType<typeof FilePreviewDialog>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getFilePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 上传文件 */
function handleUpload() {
  formRef.value?.open()
}

/** 预览文件：文件名用于识别类型，type 为 MIME，由预览组件转换为扩展名 */
function handlePreview(row: FileRespVO) {
  previewRef.value?.open({
    url: row.url,
    fileName: row.name,
    fileType: row.type,
    downloadable: true
  })
}

/** 复制链接到剪贴板 */
async function handleCopyUrl(text: string) {
  const { copy, copied, isSupported } = useClipboard({ legacy: true, source: text })
  if (!isSupported) {
    message.error(t('common.copyError'))
    return
  }
  await copy()
  if (unref(copied)) {
    message.success(t('common.copySuccess'))
  }
}

/** 删除文件 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteFile(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的文件编号 */
function handleRowCheckboxChange(rows: FileRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除文件 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteFileList(checkedIds.value)
  checkedIds.value = []
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)

// 从文件配置页切回缓存的列表时，保留筛选和分页，重新获取地址及私有桶签名
let refreshOnActivate = false
onDeactivated(() => {
  refreshOnActivate = true
})
onActivated(() => {
  if (refreshOnActivate) {
    refreshOnActivate = false
    return handleRefresh()
  }
})
</script>

<template>
  <DocAlert title="上传下载" url="https://doc.iocoder.cn/file/" />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="文件路径" prop="path">
        <ElInput
          v-model="queryParams.path"
          placeholder="请输入文件路径"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="文件类型" prop="type" width="80">
        <ElInput
          v-model="queryParams.type"
          placeholder="请输入文件类型"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton type="primary" plain @click="handleUpload">
          <Icon icon="ep:upload" class="mr-5px" /> 上传文件
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:file:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="文件名" align="center" prop="name" :show-overflow-tooltip="true" />
      <ElTableColumn label="文件路径" align="center" prop="path" :show-overflow-tooltip="true" />
      <ElTableColumn label="URL" align="center" prop="url" :show-overflow-tooltip="true" />
      <ElTableColumn
        label="文件大小"
        align="center"
        prop="size"
        width="120"
        :formatter="(_row, _column, cellValue) => formatFileSize(cellValue)"
      />
      <ElTableColumn label="文件类型" align="center" prop="type" width="180px" />
      <ElTableColumn label="文件内容" align="center" prop="url" width="130px">
        <template #default="{ row }">
          <!-- 图片保留缩略图，点击与其他文件一样在统一弹窗中预览 -->
          <ElImage
            v-if="row.type?.includes('image')"
            class="h-80px w-80px cursor-pointer"
            lazy
            :src="row.url"
            fit="cover"
            @click="handlePreview(row)"
          />
          <template v-else>
            <ElLink type="primary" underline="never" @click="handlePreview(row)">预览</ElLink>
            <ElLink
              class="ml-12px"
              type="primary"
              download
              :href="row.url"
              underline="never"
              target="_blank"
            >
              下载
            </ElLink>
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="上传时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton link type="primary" @click="handleCopyUrl(scope.row.url)"> 复制链接 </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:file:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 上传弹窗 -->
  <FileForm ref="formRef" @success="handleRefresh" />
  <!-- 文件预览弹窗 -->
  <FilePreviewDialog ref="previewRef" />
</template>
