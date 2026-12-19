<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { PmsProjectGroupRespVO } from '@/api/pms/pm/project/group'

import Sortable from 'sortablejs'

import {
  deleteProjectGroup,
  getProjectGroupList,
  updateProjectGroupSort
} from '@/api/pms/pm/project/group'
import { checkPermi } from '@/utils/permission'
import { PmsProjectGroupType } from '@/utils/constants'
import { getProjectGroupTypeName } from '@/views/pms/pm/utils'

import ProjectGroupForm from './project-group-form.vue'

defineOptions({ name: 'PmsProjectGroupList' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(true)
const sortLoading = ref(false)
const sortChanged = ref(false)
const groupList = ref<PmsProjectGroupRespVO[]>([])
const tableRef = ref<TableInstance>()
const formRef = ref<InstanceType<typeof ProjectGroupForm>>()
let sortable: Sortable | undefined // 表格拖拽实例

/** 打开弹窗 */
function open() {
  dialogVisible.value = true
  handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    groupList.value = await getProjectGroupList()
    sortChanged.value = false
    await nextTick()
    initSortable()
  } finally {
    loading.value = false
  }
}

/** 分组表单提交成功 */
async function handleFormSuccess() {
  await handleRefresh()
  emit('success')
}

/** 新增或编辑项目分组 */
function handleForm(group?: PmsProjectGroupRespVO) {
  return formRef.value?.open(group)
}

/** 初始化表格拖拽排序 */
function initSortable() {
  sortable?.destroy()
  const tableBody = tableRef.value?.$el.querySelector('.el-table__body-wrapper tbody')
  if (!tableBody) {
    return
  }
  sortable = Sortable.create(tableBody, {
    animation: 150,
    disabled: !checkPermi(['pms:pm:project-group:update']),
    handle: '.drag-handle',
    onEnd: ({ newIndex, oldIndex }) => {
      if (oldIndex === undefined || newIndex === undefined || oldIndex === newIndex) {
        return
      }
      groupList.value.splice(newIndex, 0, groupList.value.splice(oldIndex, 1)[0])
      sortChanged.value = true
    }
  })
}

/** 保存项目分组排序 */
async function handleSaveSort() {
  sortLoading.value = true
  try {
    // 提交排序
    await updateProjectGroupSort(
      groupList.value.map((group, index) => ({ id: group.id, sort: index }))
    )
    message.success('保存排序成功')
    emit('success')
    dialogVisible.value = false
  } finally {
    sortLoading.value = false
  }
}

/** 删除项目分组 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteProjectGroup(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
    emit('success')
  } catch {}
}

/** 弹窗关闭后销毁拖拽实例 */
function handleClosed() {
  sortable?.destroy()
  sortable = undefined
}

/** 卸载 */
onBeforeUnmount(() => sortable?.destroy())

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="管理分组" width="760px" @closed="handleClosed">
    <!-- 分组说明与操作 -->
    <div class="mb-16px flex items-center justify-between">
      <div class="text-13px text-[var(--el-text-color-secondary)]">
        项目分组是个人视图，不会影响其他项目成员
      </div>
      <el-button
        v-hasPermi="['pms:pm:project-group:create']"
        plain
        type="primary"
        @click="handleForm()"
      >
        新增分组
      </el-button>
    </div>

    <!-- 分组列表 -->
    <el-table ref="tableRef" v-loading="loading" :data="groupList" max-height="440" row-key="id">
      <el-table-column align="center" width="60">
        <template #default>
          <el-tooltip content="拖动排序" placement="top">
            <Icon
              class="drag-handle cursor-move text-[var(--el-text-color-secondary)]"
              icon="ep:rank"
            />
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="分组名称" min-width="220" prop="name" />
      <el-table-column align="center" label="分组类型" width="130">
        <template #default="scope">{{ getProjectGroupTypeName(scope.row.type) }}</template>
      </el-table-column>
      <el-table-column align="center" label="项目数量" prop="projectCount" width="130" />
      <el-table-column align="center" label="操作" width="140">
        <template #default="scope">
          <template v-if="scope.row.type === PmsProjectGroupType.CUSTOM">
            <el-button
              v-hasPermi="['pms:pm:project-group:update']"
              link
              type="primary"
              @click="handleForm(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              v-hasPermi="['pms:pm:project-group:delete']"
              link
              type="danger"
              @click="handleDelete(scope.row.id)"
            >
              删除
            </el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>
    <template #footer>
      <el-button
        v-hasPermi="['pms:pm:project-group:update']"
        :disabled="!sortChanged"
        :loading="sortLoading"
        type="primary"
        @click="handleSaveSort"
      >
        保存排序
      </el-button>
      <el-button @click="dialogVisible = false">关闭</el-button>
    </template>
  </Dialog>

  <!-- 表单弹窗 -->
  <ProjectGroupForm ref="formRef" @success="handleFormSuccess" />
</template>
