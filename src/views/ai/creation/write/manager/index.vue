<!-- 写作管理列表页 -->
<script setup lang="ts">
import type { AiWritePageReqVO, AiWriteRespVO, AiWriteSceneParams } from '@/api/ai/creation/write'
import type { UserSimpleRespVO } from '@/api/system/user'
import type { FormInstance } from 'element-plus'

import { deleteWrite, getWritePage } from '@/api/ai/creation/write'
import { getSimpleUserList } from '@/api/system/user'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel, getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { formatTokenCount } from '@/views/ai/utils'

defineOptions({ name: 'AiWriteManager' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiWriteRespVO[]>([])
const total = ref(0)
const queryParams = reactive<AiWritePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  type: undefined,
  platform: undefined,
  createTime: undefined
})
const queryFormRef = ref<FormInstance>()
const userList = ref<UserSimpleRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWritePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 场景参数的展示，如“自动 → 英文 · 技术”；旧记录为空。后端未设置的键返回 null */
function formatSceneParams(params?: AiWriteSceneParams | null) {
  if (!params) {
    return ''
  }
  const language = (value?: number) => getDictLabel(DICT_TYPE.AI_WRITE_LANGUAGE, value)
  return [
    params.targetLanguage
      ? `${language(params.sourceLanguage)} → ${language(params.targetLanguage)}`
      : '',
    params.domain,
    params.preserveFormat != null ? (params.preserveFormat ? '保留格式' : '不保留格式') : '',
    params.mode,
    params.style,
    params.audience,
    params.emoji != null ? (params.emoji ? '使用 emoji' : '不用 emoji') : '',
    params.tagCount != null ? `${params.tagCount} 个标签` : '',
    params.period,
    params.role
  ]
    .filter(Boolean)
    .join(' · ')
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

/** 删除按钮操作 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteWrite(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(async () => {
  handleRefresh()
  // 获得用户列表
  userList.value = await getSimpleUserList()
})
</script>

<template>
  <DocAlert title="AI 写作翻译" url="https://doc.iocoder.cn/ai/write/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="用户编号" prop="userId">
        <ElSelect
          v-model="queryParams.userId"
          clearable
          placeholder="请输入用户编号"
          class="!w-240px"
        >
          <ElOption
            v-for="item in userList"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="写作类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择写作类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_WRITE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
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
      <ElTableColumn label="编号" align="center" prop="id" width="120" fixed="left" />
      <ElTableColumn label="用户" align="center" prop="userId" width="180">
        <template #default="scope">
          <span>{{ userList.find((item) => item.id === scope.row.userId)?.nickname }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="写作类型" align="center" prop="type">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_WRITE_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="平台" align="center" prop="platform" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_PLATFORM" :value="scope.row.platform" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="模型" align="center" prop="model" width="180" />
      <ElTableColumn
        label="生成内容提示"
        align="center"
        prop="prompt"
        width="180"
        show-overflow-tooltip
      />
      <ElTableColumn label="生成的内容" align="center" prop="generatedContent" width="180" />
      <ElTableColumn label="原文" align="center" prop="originalContent" width="180" />
      <ElTableColumn label="长度" align="center" prop="length">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_WRITE_LENGTH" :value="scope.row.length" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="格式" align="center" prop="format">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_WRITE_FORMAT" :value="scope.row.format" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="语气" align="center" prop="tone">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_WRITE_TONE" :value="scope.row.tone" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="语言" align="center" prop="language">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_WRITE_LANGUAGE" :value="scope.row.language" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="场景参数" align="center" prop="sceneParams" width="180">
        <template #default="scope">{{ formatSceneParams(scope.row.sceneParams) }}</template>
      </ElTableColumn>
      <ElTableColumn label="输入 Token" align="center" prop="inputTokens" width="110">
        <template #default="scope">{{ formatTokenCount(scope.row.inputTokens) }}</template>
      </ElTableColumn>
      <ElTableColumn label="输出 Token" align="center" prop="outputTokens" width="110">
        <template #default="scope">{{ formatTokenCount(scope.row.outputTokens) }}</template>
      </ElTableColumn>
      <ElTableColumn label="合计 Token" align="center" prop="totalTokens" width="110">
        <template #default="scope">{{ formatTokenCount(scope.row.totalTokens) }}</template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="错误信息" align="center" prop="errorMessage" />
      <ElTableColumn label="操作" align="right">
        <template #default="scope">
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['ai:write:delete']"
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
</template>
