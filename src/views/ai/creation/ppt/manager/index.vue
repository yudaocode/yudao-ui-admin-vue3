<!-- PPT 管理列表页 -->
<script setup lang="ts">
import type { AiPptRespVO } from '@/api/ai/creation/ppt'
import type { FormInstance } from 'element-plus'

import { deletePpt, exportPpt, getPptPage } from '@/api/ai/creation/ppt'
import { DICT_TYPE, AiPptExportFormatEnum, AiPptStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { UserSelect } from '@/views/system/user/components'

import { PptPreview, PptOutlineForm } from '../components'

defineOptions({ name: 'AiPptManager' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiPptRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  title: undefined,
  status: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const exportingId = ref<number>() // 导出中的 PPT 编号

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPptPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const previewRef = ref<InstanceType<typeof PptPreview>>()
/** 预览 */
function openPreview(id: number) {
  previewRef.value?.open(id)
}

const outlineRef = ref<InstanceType<typeof PptOutlineForm>>()
/** 查看大纲 */
function openOutline(id: number) {
  outlineRef.value?.open(id)
}

/** 删除按钮操作 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm('确定删除该 PPT 吗？只删除记录，图片文件不随之删除。')
  } catch {
    return
  }
  // 发起删除
  await deletePpt(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出：文件名取标题 */
async function handleExport(row: AiPptRespVO, format: AiPptExportFormatEnum) {
  exportingId.value = row.id
  try {
    const data = await exportPpt(row.id, format)
    download[format](data, `${row.title}.${format}`)
  } finally {
    exportingId.value = undefined
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI PPT 生成" url="https://doc.iocoder.cn/ai/ppt/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="用户" prop="userId">
        <UserSelect v-model="queryParams.userId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="标题" prop="title">
        <ElInput
          v-model="queryParams.title"
          placeholder="请输入标题"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_PPT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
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
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" width="90" fixed="left" />
      <ElTableColumn label="用户" align="center" prop="userNickname" min-width="120" />
      <ElTableColumn label="标题" prop="title" min-width="200" />
      <ElTableColumn label="封面" align="center" width="130" :show-overflow-tooltip="false">
        <template #default="{ row }">
          <ElImage
            v-if="row.coverUrl"
            :src="row.coverUrl"
            fit="cover"
            class="h-56px w-100px rounded-4px"
            :preview-src-list="[row.coverUrl]"
            preview-teleported
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="页数" align="center" width="90">
        <template #default="{ row }">{{ row.finishCount }} / {{ row.slideCount }}</template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_PPT_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="失败原因" prop="errorMessage" min-width="200">
        <template #default="{ row }">
          <span v-if="row.status === AiPptStatusEnum.FAIL" class="text-[var(--el-color-danger)]">
            {{ row.errorMessage }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn
        label="操作"
        align="right"
        width="220"
        fixed="right"
        :show-overflow-tooltip="false"
      >
        <template #default="{ row }">
          <div class="flex items-center justify-end">
            <ElButton
              link
              type="primary"
              @click="openPreview(row.id)"
              v-hasPermi="['ai:ppt:query']"
            >
              预览
            </ElButton>
            <ElButton
              link
              type="primary"
              @click="openOutline(row.id)"
              v-hasPermi="['ai:ppt:query']"
            >
              查看大纲
            </ElButton>
            <ElDropdown
              v-if="row.status === AiPptStatusEnum.SUCCESS"
              v-hasPermi="['ai:ppt:query']"
              trigger="click"
              :disabled="exportingId === row.id"
              @command="(format: AiPptExportFormatEnum) => handleExport(row, format)"
              class="ml-12px"
            >
              <ElButton link type="primary" :loading="exportingId === row.id">导出</ElButton>
              <template #dropdown>
                <ElDropdownMenu>
                  <ElDropdownItem :command="AiPptExportFormatEnum.PPTX"> 导出 PPTX </ElDropdownItem>
                  <ElDropdownItem :command="AiPptExportFormatEnum.PDF"> 导出 PDF </ElDropdownItem>
                </ElDropdownMenu>
              </template>
            </ElDropdown>
            <ElButton
              link
              type="danger"
              class="ml-12px"
              :disabled="row.status === AiPptStatusEnum.IN_PROGRESS"
              @click="handleDelete(row.id)"
              v-hasPermi="['ai:ppt:delete']"
            >
              删除
            </ElButton>
          </div>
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

  <!-- 预览、大纲：只读 -->
  <PptPreview ref="previewRef" readonly />
  <PptOutlineForm ref="outlineRef" readonly />
</template>
