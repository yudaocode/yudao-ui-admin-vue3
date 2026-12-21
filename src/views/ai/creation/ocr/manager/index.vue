<!-- 文字识别记录管理列表页 -->
<script setup lang="ts">
import type { AiOcrRespVO } from '@/api/ai/creation/ocr'
import type { FormInstance } from 'element-plus'

import { deleteOcr, getOcrPage } from '@/api/ai/creation/ocr'
import { DICT_TYPE, AiOcrStatusEnum } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter, formatMsDuration } from '@/utils/date'
import { UserSelect } from '@/views/system/user/components'

import OcrDetail from './modules/detail.vue'

defineOptions({ name: 'AiOcrManager' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiOcrRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  platform: undefined,
  status: undefined,
  fileName: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOcrPage(queryParams)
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

const detailRef = ref<InstanceType<typeof OcrDetail>>()
/** 详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 删除按钮操作 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteOcr(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 图片识别" url="https://doc.iocoder.cn/ai/ocr/" />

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
      <ElFormItem label="平台" prop="platform">
        <ElSelect
          v-model="queryParams.platform"
          placeholder="请选择平台"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.AI_PLATFORM)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption label="识别成功" :value="AiOcrStatusEnum.SUCCESS" />
          <ElOption label="识别失败" :value="AiOcrStatusEnum.FAIL" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="文件名" prop="fileName">
        <ElInput
          v-model="queryParams.fileName"
          placeholder="请输入文件名"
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
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" width="90" fixed="left" />
      <ElTableColumn label="图片" align="center" prop="imageUrl" width="100">
        <template #default="{ row }">
          <ElImage
            v-if="row.imageUrl"
            :src="row.imageUrl"
            :preview-src-list="[row.imageUrl]"
            preview-teleported
            fit="cover"
            class="h-40px w-40px rounded-4px"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="文件名" prop="fileName" min-width="200" />
      <ElTableColumn label="用户" align="center" prop="userNickname" min-width="120" />
      <ElTableColumn label="状态" align="center" prop="status" width="100">
        <template #default="{ row }">
          <ElTag :type="row.status === AiOcrStatusEnum.SUCCESS ? 'success' : 'danger'">
            {{ row.status === AiOcrStatusEnum.SUCCESS ? '识别成功' : '识别失败' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="平台" align="center" prop="platform" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_PLATFORM" :value="row.platform" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="模型" align="center" prop="modelName" min-width="160">
        <template #default="{ row }">{{ row.modelName || row.model }}</template>
      </ElTableColumn>
      <ElTableColumn label="耗时" align="center" prop="duration" width="100">
        <template #default="{ row }">{{ formatMsDuration(row.duration) }}</template>
      </ElTableColumn>
      <ElTableColumn label="失败原因" prop="errorMessage" min-width="200">
        <template #default="{ row }">
          <span v-if="row.status === AiOcrStatusEnum.FAIL" class="text-[var(--el-color-danger)]">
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
      <ElTableColumn label="操作" align="right" width="120" fixed="right">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)" v-hasPermi="['ai:ocr:query']">
            详情
          </ElButton>
          <ElButton link type="danger" @click="handleDelete(row.id)" v-hasPermi="['ai:ocr:delete']">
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

  <!-- 详情弹窗 -->
  <OcrDetail ref="detailRef" />
</template>
