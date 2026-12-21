<!-- 视频生成管理列表页 -->
<script setup lang="ts">
import type { AiVideoRespVO } from '@/api/ai/creation/video'
import type { FormInstance } from 'element-plus'

import { getVideoPage, updateVideo } from '@/api/ai/creation/video'
import { DICT_TYPE, AiVideoStatusEnum } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions, getBoolDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'AiVideoManager' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiVideoRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  type: undefined,
  platform: undefined,
  status: undefined,
  publicStatus: undefined,
  prompt: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getVideoPage(queryParams)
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

/** 公开 / 不公开：已公开的作品不论当前状态都可撤回，未公开的作品需生成成功才能公开 */
async function handlePublicStatus(row: AiVideoRespVO) {
  const publicStatus = !row.publicStatus
  try {
    await message.confirm(`确认要将该视频设为【${publicStatus ? '公开' : '不公开'}】吗？`)
  } catch {
    return
  }
  await updateVideo({ id: row.id, publicStatus })
  message.success(t('common.updateSuccess'))
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 视频生成" url="https://doc.iocoder.cn/ai/video/" />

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
      <ElFormItem label="创作类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择创作类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_VIDEO_TYPE)"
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
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_VIDEO_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="是否公开" prop="publicStatus">
        <ElSelect
          v-model="queryParams.publicStatus"
          placeholder="请选择是否公开"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
            :key="String(dict.value)"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="提示词" prop="prompt">
        <ElInput
          v-model="queryParams.prompt"
          placeholder="请输入提示词"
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
      <ElTableColumn label="视频" align="center" width="140" :show-overflow-tooltip="false">
        <template #default="{ row }">
          <ElLink
            v-if="row.status === AiVideoStatusEnum.SUCCESS && row.videoUrl"
            type="primary"
            :href="row.videoUrl"
            target="_blank"
          >
            <Icon icon="ep:video-play" class="mr-4px" /> 播放
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="用户" align="center" prop="userNickname" min-width="120" />
      <ElTableColumn label="创作类型" align="center" prop="type" width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_VIDEO_TYPE" :value="row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_VIDEO_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="平台" align="center" prop="platform" width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_PLATFORM" :value="row.platform" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="模型" align="center" prop="model" min-width="160" />
      <ElTableColumn label="提示词" prop="prompt" min-width="200" />
      <ElTableColumn label="时长" align="center" prop="duration" width="80">
        <template #default="{ row }">{{ row.duration ? row.duration + ' 秒' : '' }}</template>
      </ElTableColumn>
      <ElTableColumn label="是否公开" align="center" prop="publicStatus" width="90">
        <template #default="{ row }">
          <ElTag :type="row.publicStatus ? 'success' : 'info'">
            {{ row.publicStatus ? '已公开' : '未公开' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="失败原因" prop="errorMessage" min-width="200">
        <template #default="{ row }">
          <span v-if="row.status === AiVideoStatusEnum.FAIL" class="text-[var(--el-color-danger)]">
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
      <ElTableColumn label="操作" align="right" width="100" fixed="right">
        <template #default="{ row }">
          <ElButton
            link
            :type="row.publicStatus ? 'warning' : 'success'"
            :disabled="!row.publicStatus && row.status !== AiVideoStatusEnum.SUCCESS"
            @click="handlePublicStatus(row)"
            v-hasPermi="['ai:video:update']"
          >
            {{ row.publicStatus ? '不公开' : '公开' }}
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
