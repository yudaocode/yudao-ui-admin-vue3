<!-- 项目成员列表 -->
<script lang="ts" setup>
import type { PmsProjectRespVO } from '@/api/pms/pm/project'
import type { PmsProjectMemberRespVO } from '@/api/pms/pm/project/member'

import { deleteProjectMember, getProjectMemberList } from '@/api/pms/pm/project/member'
import { getDictLabel } from '@/utils/dict'
import { DICT_TYPE } from '@/utils/constants'

import ProjectMemberForm from './member-form.vue'

defineOptions({ name: 'PmsProjectMemberList' })

const props = defineProps<{
  project: PmsProjectRespVO
  editable: boolean
}>()

const message = useMessage()

const loading = ref(false)
const memberList = ref<PmsProjectMemberRespVO[]>([])
const memberFormRef = ref<InstanceType<typeof ProjectMemberForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    memberList.value = await getProjectMemberList(props.project.id)
  } finally {
    loading.value = false
  }
}

/** 删除项目成员 */
async function handleDelete(member: PmsProjectMemberRespVO) {
  try {
    await message.delConfirm(`确认将“${member.nickname}”移出项目吗？`)
    // 发起删除
    await deleteProjectMember(props.project.id, member.userId)
    message.success('成员已移出项目')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div>
    <!-- 成员列表标题与操作 -->
    <div class="mb-16px flex items-center justify-between gap-16px">
      <h3 class="m-0 text-18px font-600">项目成员</h3>
      <el-button
        v-if="project.adminStatus && editable"
        v-hasPermi="['pms:pm:project-member:update']"
        type="primary"
        @click="memberFormRef?.open('create', project.id, project.name, memberList)"
      >
        新增成员
      </el-button>
    </div>

    <!-- 成员列表 -->
    <el-table v-loading="loading" :data="memberList">
      <el-table-column label="成员" min-width="200">
        <template #default="scope">
          <div class="flex items-center">
            <el-avatar :size="30" :src="scope.row.avatar">
              {{ scope.row.nickname?.slice(0, 1) }}
            </el-avatar>
            <span class="ml-8px">{{ scope.row.nickname || `用户 #${scope.row.userId}` }}</span>
            <el-tag v-if="scope.row.creatorStatus" class="ml-8px" effect="plain" type="success">
              创建人
            </el-tag>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="项目级别" min-width="160">
        <template #default="scope">
          {{ getDictLabel(DICT_TYPE.PMS_PROJECT_MEMBER_LEVEL, scope.row.level) }}
        </template>
      </el-table-column>
      <el-table-column
        v-if="project.adminStatus && editable"
        align="center"
        fixed="right"
        label="操作"
        width="140"
      >
        <template #default="scope">
          <el-button
            v-hasPermi="['pms:pm:project-member:update']"
            :disabled="scope.row.creatorStatus"
            link
            type="primary"
            @click="memberFormRef?.open('update', project.id, project.name, memberList, scope.row)"
          >
            修改
          </el-button>
          <el-button
            v-hasPermi="['pms:pm:project-member:update']"
            :disabled="scope.row.creatorStatus"
            link
            type="danger"
            @click="handleDelete(scope.row)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <ProjectMemberForm ref="memberFormRef" @success="handleRefresh" />
  </div>
</template>
