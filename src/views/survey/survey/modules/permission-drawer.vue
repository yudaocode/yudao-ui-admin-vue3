<!-- 问卷协作者管理 -->
<script lang="ts" setup>
import type { SurveyPermissionRespVO } from '@/api/survey/survey/permission'
import type { SurveyRespVO } from '@/api/survey/survey'

import {
  createSurveyPermissionList,
  deleteSurveyPermission,
  getSurveyPermissionList,
  updateSurveyPermission
} from '@/api/survey/survey/permission'
import { SurveyPermissionLevelEnum } from '@/utils/constants'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'SurveyPermissionDrawer' })

const LEVELS = [
  { value: SurveyPermissionLevelEnum.READ, label: '只读' },
  { value: SurveyPermissionLevelEnum.WRITE, label: '读写' }
]
const USER_MAX_COUNT = 50 // 单次添加上限

const message = useMessage()

const drawerVisible = ref(false)
const loading = ref(false)
const failed = ref(false)
const submitting = ref(false)
const survey = ref<SurveyRespVO>()
const list = ref<SurveyPermissionRespVO[]>([])
const userIds = ref<number[]>([])
const level = ref<number>(SurveyPermissionLevelEnum.WRITE)

/** 刷新协作者 */
async function handleRefresh() {
  if (!survey.value) {
    return
  }
  loading.value = true
  failed.value = false
  try {
    list.value = await getSurveyPermissionList(survey.value.id)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 打开抽屉 */
async function open(row: SurveyRespVO) {
  survey.value = row
  list.value = []
  userIds.value = []
  level.value = SurveyPermissionLevelEnum.WRITE
  drawerVisible.value = true
  await handleRefresh()
}

/** 添加协作者 */
async function handleCreate() {
  if (!survey.value || userIds.value.length === 0) {
    message.warning('请选择协作者')
    return
  }
  if (userIds.value.length > USER_MAX_COUNT) {
    message.warning(`单次最多添加 ${USER_MAX_COUNT} 位协作者`)
    return
  }
  submitting.value = true
  try {
    await createSurveyPermissionList({
      surveyId: survey.value.id,
      userIds: userIds.value,
      level: level.value
    })
    message.success('操作成功')
    userIds.value = []
    await handleRefresh()
  } finally {
    submitting.value = false
  }
}

/** 修改权限；请求成功后才更新展示 */
async function handleUpdate(row: SurveyPermissionRespVO, value: number) {
  loading.value = true
  try {
    await updateSurveyPermission({ id: row.id, level: value })
    row.level = value
    message.success('操作成功')
  } finally {
    loading.value = false
  }
}

/** 移除协作者 */
async function handleDelete(row: SurveyPermissionRespVO) {
  try {
    await message.delConfirm(`确定移除协作者「${row.nickname}」吗？`)
  } catch {
    return
  }
  loading.value = true
  try {
    await deleteSurveyPermission(row.id)
    message.success('删除成功')
    await handleRefresh()
  } finally {
    loading.value = false
  }
}

/** 供父组件打开抽屉 */
defineExpose({ open })
</script>

<template>
  <ElDrawer v-model="drawerVisible" title="协作者" size="640px" destroy-on-close>
    <div class="mb-16px flex items-center gap-8px text-14px">
      <span class="truncate" :title="survey?.title">{{ survey?.title }}</span>
      <ElTag size="small" type="info">负责人 {{ survey?.ownerName }}</ElTag>
    </div>
    <div class="rounded-4px bg-[var(--el-fill-color-light)] p-14px">
      <UserSelect v-model="userIds" multiple placeholder="请选择要添加的协作者" />
      <div class="mt-10px flex items-center">
        <ElRadioGroup v-model="level">
          <ElRadio v-for="item in LEVELS" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
        <ElButton
          v-hasPermi="['survey:permission:manage']"
          class="ml-auto"
          type="primary"
          :loading="submitting"
          @click="handleCreate"
        >
          添加
        </ElButton>
      </div>
      <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
        「只读」可以查看问卷、答卷与统计；「读写」还可以编辑、投放、导出，以及作废答卷
      </div>
    </div>
    <ElResult v-if="failed" icon="error" title="加载失败">
      <template #extra><ElButton @click="handleRefresh">重试</ElButton></template>
    </ElResult>
    <ElTable v-else v-loading="loading" class="mt-16px" :data="list" empty-text="暂无协作者">
      <ElTableColumn label="姓名" prop="nickname" min-width="100" show-overflow-tooltip />
      <ElTableColumn label="部门" prop="deptName" min-width="110" show-overflow-tooltip />
      <ElTableColumn label="权限" width="140">
        <template #default="{ row }">
          <ElSelect
            :model-value="row.level"
            aria-label="权限"
            @change="(value: number) => handleUpdate(row, value)"
          >
            <ElOption
              v-for="item in LEVELS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="80">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['survey:permission:manage']"
            link
            type="danger"
            @click="handleDelete(row)"
          >
            移除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ElDrawer>
</template>
