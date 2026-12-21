<!-- AI 短剧：我的项目 -->
<script setup lang="ts">
import type { AiDramaProjectRespVO } from '@/api/ai/creation/drama/project'

import { deleteDramaProjectMy, getDramaProjectMyPage } from '@/api/ai/creation/drama/project'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'AiDramaMyList' })

const emit = defineEmits<{ edit: [id: number]; create: []; market: [] }>() // 进入项目表单、新建页、短剧市场
const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const list = ref<AiDramaProjectRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined as string | undefined,
  status: undefined as number | undefined,
  composeStatus: undefined as number | undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDramaProjectMyPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索项目列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.name = undefined
  queryParams.status = undefined
  queryParams.composeStatus = undefined
  handleQuery()
}

/** 删除项目 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm('删除后剧本、资产、分镜一并删除，是否继续？')
  } catch {
    return
  }
  await deleteDramaProjectMy(id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

defineExpose({ handleRefresh })
</script>

<template>
  <div>
    <ElForm :model="queryParams" :inline="true" label-width="68px">
      <ElFormItem label="项目名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入项目名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="项目状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="全部" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_DRAMA_PROJECT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="成片状态" prop="composeStatus">
        <ElSelect v-model="queryParams.composeStatus" placeholder="全部" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_DRAMA_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton type="primary" plain @click="emit('create')">
          <Icon icon="ep:plus" class="mr-5px" /> 新建项目
        </ElButton>
        <ElButton @click="emit('market')">
          <Icon icon="ep:shop" class="mr-5px" /> 短剧市场
        </ElButton>
      </ElFormItem>
    </ElForm>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="项目名称" min-width="180">
        <template #default="{ row }">
          <ElLink type="primary" @click="emit('edit', row.id)">{{ row.name }}</ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="画风" align="center" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_DRAMA_STYLE" :value="row.style" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="画幅" prop="composeAspectRatio" align="center" width="80" />
      <ElTableColumn label="项目状态" align="center" width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.AI_DRAMA_PROJECT_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="镜头视频" align="center" width="100">
        <template #default="{ row }">
          {{ row.storyboardSuccessCount }} / {{ row.storyboardCount }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="成片" align="center" width="100">
        <template #default="{ row }">
          <DictTag
            v-if="row.composeStatus"
            :type="DICT_TYPE.AI_DRAMA_STATUS"
            :value="row.composeStatus"
          />
          <span v-else class="text-[var(--el-text-color-secondary)]">未合成</span>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" align="right" width="120" fixed="right">
        <template #default="{ row }">
          <ElButton link type="primary" @click="emit('edit', row.id)">编辑</ElButton>
          <ElButton link type="danger" @click="handleDelete(row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </div>
</template>
