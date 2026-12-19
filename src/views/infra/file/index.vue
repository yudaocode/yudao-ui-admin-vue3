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
    // 发起删除
    await deleteFile(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 记录勾选的文件编号 */
function handleRowCheckboxChange(rows: FileRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除文件 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
    // 发起批量删除
    await deleteFileList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <doc-alert title="上传下载" url="https://doc.iocoder.cn/file/" />
  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="文件路径" prop="path">
        <el-input
          v-model="queryParams.path"
          placeholder="请输入文件路径"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="文件类型" prop="type" width="80">
        <el-input
          v-model="queryParams.type"
          placeholder="请输入文件类型"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button type="primary" plain @click="handleUpload">
          <Icon icon="ep:upload" class="mr-5px" /> 上传文件
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:file:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column label="文件名" align="center" prop="name" :show-overflow-tooltip="true" />
      <el-table-column label="文件路径" align="center" prop="path" :show-overflow-tooltip="true" />
      <el-table-column label="URL" align="center" prop="url" :show-overflow-tooltip="true" />
      <el-table-column
        label="文件大小"
        align="center"
        prop="size"
        width="120"
        :formatter="(_row, _column, cellValue) => formatFileSize(cellValue)"
      />
      <el-table-column label="文件类型" align="center" prop="type" width="180px" />
      <el-table-column label="文件内容" align="center" prop="url" width="130px">
        <template #default="{ row }">
          <!-- 图片保留缩略图，点击与其他文件一样在统一弹窗中预览 -->
          <el-image
            v-if="row.type?.includes('image')"
            class="h-80px w-80px cursor-pointer"
            lazy
            :src="row.url"
            fit="cover"
            @click="handlePreview(row)"
          />
          <template v-else>
            <el-link type="primary" :underline="false" @click="handlePreview(row)">预览</el-link>
            <el-link
              class="ml-12px"
              type="primary"
              download
              :href="row.url"
              :underline="false"
              target="_blank"
            >
              下载
            </el-link>
          </template>
        </template>
      </el-table-column>
      <el-table-column
        label="上传时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button link type="primary" @click="handleCopyUrl(scope.row.url)">
            复制链接
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:file:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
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
