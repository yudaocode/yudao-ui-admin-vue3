<!-- AI 短剧制作管理：项目列表 -->
<script setup lang="ts">
import type { AiDramaProjectRespVO } from '@/api/ai/creation/drama/project'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE, AiDramaStatusEnum } from '@/utils/constants'
import { getIntDictOptions, getBoolDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter, formatSeconds } from '@/utils/date'
import {
  getDramaProjectPage,
  updateDramaProjectPublicStatus
} from '@/api/ai/creation/drama/project'
import { UserSelect } from '@/views/system/user/components'
import { DRAMA_ASPECT_RATIOS } from '@/views/ai/utils'

defineOptions({ name: 'AiDramaProjectList' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiDramaProjectRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  name: undefined,
  status: undefined,
  composeStatus: undefined,
  publicStatus: undefined,
  aspectRatio: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 查询列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDramaProjectPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置按钮操作 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 公开 / 不公开：已公开的项目不论当前成片状态都可撤回，未公开的项目需成片成功才能公开 */
async function handlePublicStatus(row: AiDramaProjectRespVO) {
  const publicStatus = !row.publicStatus
  try {
    await message.confirm(`确认要将该项目设为【${publicStatus ? '公开' : '不公开'}】吗？`)
  } catch {
    return
  }
  await updateDramaProjectPublicStatus({ id: row.id, publicStatus })
  message.success(t('common.updateSuccess'))
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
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
      <ElFormItem label="项目名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入项目名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="项目状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择项目状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_DRAMA_PROJECT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="成片状态" prop="composeStatus">
        <ElSelect
          v-model="queryParams.composeStatus"
          placeholder="请选择成片状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_DRAMA_STATUS)"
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
      <ElFormItem label="画幅" prop="aspectRatio">
        <ElSelect
          v-model="queryParams.aspectRatio"
          placeholder="请选择画幅"
          clearable
          class="!w-240px"
        >
          <ElOption v-for="item in DRAMA_ASPECT_RATIOS" :key="item" :label="item" :value="item" />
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
      <ElTableColumn label="项目名称" prop="name" min-width="160" />
      <ElTableColumn label="用户" align="center" prop="userNickname" min-width="120" />
      <ElTableColumn label="画风" align="center" prop="style" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_DRAMA_STYLE" :value="row.style" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="画幅" align="center" prop="composeAspectRatio" width="80" />
      <ElTableColumn label="项目状态" align="center" prop="status" width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_DRAMA_PROJECT_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="镜头" align="center" width="90">
        <template #default="{ row }">
          {{ row.storyboardSuccessCount || 0 }} / {{ row.storyboardCount || 0 }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="成片" align="center" width="140" :show-overflow-tooltip="false">
        <template #default="{ row }">
          <ElLink
            v-if="row.composeStatus === AiDramaStatusEnum.SUCCESS && row.composeFileUrl"
            type="primary"
            :href="row.composeFileUrl"
            target="_blank"
          >
            <Icon icon="ep:video-play" class="mr-4px" />
            {{ formatSeconds(row.composeDuration) }}
          </ElLink>
          <DictTag
            v-else-if="row.composeStatus"
            :type="DICT_TYPE.AI_DRAMA_STATUS"
            :value="row.composeStatus"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="是否公开" align="center" prop="publicStatus" width="90">
        <template #default="{ row }">
          <ElTag :type="row.publicStatus ? 'success' : 'info'">
            {{ row.publicStatus ? '已公开' : '未公开' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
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
            :disabled="!row.publicStatus && row.composeStatus !== AiDramaStatusEnum.SUCCESS"
            @click="handlePublicStatus(row)"
            v-hasPermi="['ai:drama:update']"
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
