<!-- 语音识别记录列表页 -->
<script setup lang="ts">
import type { AiAsrRespVO } from '@/api/ai1/creation/asr'

import { deleteAsr, getAsrPage } from '@/api/ai1/creation/asr'
import { DICT_TYPE, AiAsrStatusEnum } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { UserSelect } from '@/views/system/user/components'

import AsrDetail from './modules/detail.vue'

defineOptions({ name: 'AiAsrManager' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiAsrRespVO[]>([])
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
const queryFormRef = ref()
const detailRef = ref()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAsrPage(queryParams)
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
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 查看识别记录详情 */
function handleDetail(id: number) {
  detailRef.value.open(id)
}

/** 删除识别记录 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteAsr(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 识别耗时：毫秒转秒 */
function formatAsrDuration(duration?: number) {
  if (duration === undefined || duration === null) {
    return '-'
  }
  return `${(duration / 1000).toFixed(1)} 秒`
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
})
</script>

<template>
  <DocAlert title="AI 语音识别" url="https://doc.iocoder.cn/ai/asr/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="用户" prop="userId">
        <UserSelect v-model="queryParams.userId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="平台" prop="platform">
        <el-select
          v-model="queryParams.platform"
          placeholder="请选择平台"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.AI_PLATFORM)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option label="识别成功" :value="AiAsrStatusEnum.SUCCESS" />
          <el-option label="识别失败" :value="AiAsrStatusEnum.FAIL" />
        </el-select>
      </el-form-item>
      <el-form-item label="文件名" prop="fileName">
        <el-input
          v-model="queryParams.fileName"
          placeholder="请输入文件名"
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
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="编号" align="center" prop="id" width="90" fixed="left" />
      <el-table-column label="文件名" prop="fileName" min-width="200" />
      <el-table-column label="用户" align="center" prop="userNickname" min-width="120" />
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === AiAsrStatusEnum.SUCCESS ? 'success' : 'danger'">
            {{ row.status === AiAsrStatusEnum.SUCCESS ? '识别成功' : '识别失败' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="平台" align="center" prop="platform" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_PLATFORM" :value="row.platform" />
        </template>
      </el-table-column>
      <el-table-column label="模型" align="center" prop="modelName" min-width="160">
        <template #default="{ row }">{{ row.modelName || row.model || '-' }}</template>
      </el-table-column>
      <el-table-column label="耗时" align="center" prop="duration" width="100">
        <template #default="{ row }">{{ formatAsrDuration(row.duration) }}</template>
      </el-table-column>
      <el-table-column label="识别文本" prop="originalText" min-width="240">
        <template #default="{ row }">
          <span v-if="row.status === AiAsrStatusEnum.FAIL" class="text-[var(--el-color-danger)]">
            {{ row.errorMessage || '-' }}
          </span>
          <span v-else>{{ row.originalText }}</span>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="120" fixed="right">
        <template #default="{ row }">
          <el-button
            link
            type="primary"
            @click="handleDetail(row.id)"
            v-hasPermi="['ai1:asr:query']"
          >
            详情
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(row.id)"
            v-hasPermi="['ai1:asr:delete']"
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

  <!-- 详情弹窗 -->
  <AsrDetail ref="detailRef" />
</template>
