<!-- 科目树表页 -->
<script lang="ts" setup>
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'

import {
  deleteSubjectList,
  exportSubject,
  getSubjectList,
  updateSubjectStatus
} from '@/api/fms/config/subject'
import { DICT_TYPE, FMS_SUBJECT_STATUS, FMS_SUBJECT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { handleTree } from '@/utils/tree'
import { useFmsStore } from '@/views/fms/store/fms'

import { FmsSubjectForm } from './components'
import FmsSubjectImportForm from './modules/import-form.vue'

defineOptions({ name: 'FmsSubject' })

const subjectTypeOptions = getIntDictOptions(DICT_TYPE.FMS_SUBJECT_TYPE)

const message = useMessage()
const { t } = useI18n()
const fmsStore = useFmsStore()

const accountSetId = computed(() => fmsStore.getAccountSetId)
const subjectType = ref<number>(FMS_SUBJECT_TYPE.ASSET)
const loading = ref(false)
const list = ref<FmsSubjectRespVO[]>([])
const selectedRows = ref<FmsSubjectRespVO[]>([]) // 选中的科目
const batchLoading = ref(false)
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof FmsSubjectForm>>()
const importFormRef = ref<InstanceType<typeof FmsSubjectImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    list.value = []
    return
  }
  loading.value = true
  try {
    list.value = handleTree(
      await getSubjectList({ accountSetId: accountSetId.value, type: subjectType.value })
    )
    selectedRows.value = []
  } finally {
    loading.value = false
  }
}

/** 新增或编辑科目 */
function handleForm(row?: FmsSubjectRespVO, parent?: FmsSubjectRespVO) {
  const parentSubject = row ? findSubjectById(list.value, row.parentId) : parent
  formRef.value?.open(subjectType.value, row, parentSubject)
}

/** 删除科目 */
async function handleDelete(row: FmsSubjectRespVO) {
  if (!accountSetId.value) {
    return
  }
  try {
    await message.delConfirm(`确认删除科目“${row.code} ${row.name}”吗？`)
  } catch {
    return
  }
  await deleteSubjectList(accountSetId.value, [row.id])
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 修改科目状态 */
async function handleStatusChange(row: FmsSubjectRespVO) {
  if (!accountSetId.value || row.status === undefined) {
    return
  }
  const text = row.status === FMS_SUBJECT_STATUS.ENABLED ? '启用' : '禁用'
  try {
    await message.confirm(`确认要${text}“${row.code} ${row.name}”科目吗？`)
    await updateSubjectStatus({
      accountSetId: accountSetId.value,
      ids: [row.id],
      status: row.status
    })
  } catch {
    row.status =
      row.status === FMS_SUBJECT_STATUS.ENABLED
        ? FMS_SUBJECT_STATUS.DISABLED
        : FMS_SUBJECT_STATUS.ENABLED
    return
  }
  await handleRefresh()
}

/** 批量修改科目状态 */
async function handleBatchStatus(status: number) {
  if (!accountSetId.value || selectedRows.value.length === 0) {
    return
  }
  const text = status === FMS_SUBJECT_STATUS.ENABLED ? '启用' : '禁用'
  try {
    await message.confirm(`确认要${text}选中的 ${selectedRows.value.length} 个科目吗？`)
  } catch {
    return
  }
  batchLoading.value = true
  try {
    await updateSubjectStatus({
      accountSetId: accountSetId.value,
      ids: selectedRows.value.map((item) => item.id),
      status
    })
    message.success(t('common.updateSuccess'))
    await handleRefresh()
  } finally {
    batchLoading.value = false
  }
}

/** 记录表格选中项 */
function handleSelectionChange(rows: FmsSubjectRespVO[]) {
  selectedRows.value = rows
}

/** 批量删除科目 */
async function handleDeleteBatch() {
  if (!accountSetId.value || selectedRows.value.length === 0) {
    return
  }
  try {
    await message.delConfirm(`确认删除选中的 ${selectedRows.value.length} 个科目吗？`)
  } catch {
    return
  }
  batchLoading.value = true
  try {
    await deleteSubjectList(
      accountSetId.value,
      selectedRows.value.map((item) => item.id)
    )
    selectedRows.value = []
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } finally {
    batchLoading.value = false
  }
}

/** 导入科目 */
function handleImport() {
  if (!accountSetId.value) {
    return
  }
  importFormRef.value?.open(accountSetId.value)
}

/** 批量操作 */
async function handleBatchCommand(command: string) {
  if (command === 'enable') {
    await handleBatchStatus(FMS_SUBJECT_STATUS.ENABLED)
    return
  }
  if (command === 'disable') {
    await handleBatchStatus(FMS_SUBJECT_STATUS.DISABLED)
    return
  }
  if (command === 'delete') {
    await handleDeleteBatch()
  }
}

/** 导出科目 */
async function handleExport() {
  if (!accountSetId.value || exportLoading.value) {
    return
  }
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    const data = await exportSubject({ accountSetId: accountSetId.value, type: subjectType.value })
    download.excel(data, '科目设置.xlsx')
  } finally {
    exportLoading.value = false
  }
}

/** 根据编号查找科目树节点 */
function findSubjectById(subjects: FmsSubjectRespVO[], id?: number): FmsSubjectRespVO | undefined {
  if (!id) {
    return undefined
  }
  for (const subject of subjects) {
    if (subject.id === id) {
      return subject
    }
    const child = findSubjectById(subject.children || [], id)
    if (child) {
      return child
    }
  }
  return undefined
}

watch(subjectType, () => handleRefresh())
watch(accountSetId, () => handleRefresh())

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【设置】币别、科目、辅助核算、初始余额"
    url="https://doc.iocoder.cn/fms/config/accounting/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm class="-mb-15px" :inline="true" label-width="68px">
      <ElFormItem label="科目类别">
        <ElSelect v-model="subjectType" class="!w-240px">
          <ElOption
            v-for="item in subjectTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton
          v-hasPermi="['fms:config:subject:create']"
          plain
          type="primary"
          @click="handleForm()"
          v-if="fmsStore.isAccountSetWritable"
        >
          <Icon class="mr-5px" icon="ep:plus" />新增
        </ElButton>
        <ElButton
          v-hasPermi="['fms:config:subject:import']"
          plain
          type="warning"
          @click="handleImport"
          v-if="fmsStore.isAccountSetWritable"
        >
          <Icon class="mr-5px" icon="ep:upload" />导入
        </ElButton>
        <ElButton
          v-hasPermi="['fms:config:subject:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />导出
        </ElButton>
        <ElDropdown
          v-if="
            fmsStore.isAccountSetWritable &&
            (checkPermi(['fms:config:subject:update']) || checkPermi(['fms:config:subject:delete']))
          "
          :disabled="selectedRows.length === 0"
          class="ml-12px"
          @command="handleBatchCommand"
        >
          <ElButton :disabled="selectedRows.length === 0" :loading="batchLoading" plain>
            <Icon class="mr-5px" icon="ep:operation" />批量操作
            <Icon class="ml-5px" icon="ep:arrow-down" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem v-if="checkPermi(['fms:config:subject:update'])" command="enable">
                批量启用
              </ElDropdownItem>
              <ElDropdownItem v-if="checkPermi(['fms:config:subject:update'])" command="disable">
                批量禁用
              </ElDropdownItem>
              <ElDropdownItem
                v-if="checkPermi(['fms:config:subject:delete'])"
                command="delete"
                divided
              >
                批量删除
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      v-loading="loading"
      :data="list"
      :tree-props="{ children: 'children' }"
      border
      default-expand-all
      row-key="id"
      stripe
      @selection-change="handleSelectionChange"
    >
      <ElTableColumn v-if="fmsStore.isAccountSetWritable" type="selection" width="48" />
      <ElTableColumn label="编码" min-width="130" prop="code" />
      <ElTableColumn label="名称" min-width="190" prop="name" show-overflow-tooltip />
      <ElTableColumn label="类别" min-width="120">
        <template #default="scope">
          <dict-tag
            :type="DICT_TYPE.FMS_SUBJECT_CATEGORY"
            :value="`${scope.row.type}-${scope.row.category}`"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="余额方向" width="90">
        <template #default="scope">
          <dict-tag
            :type="DICT_TYPE.FMS_DEBIT_CREDIT_DIRECTION"
            :value="scope.row.balanceDirection"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="辅助核算" min-width="150" show-overflow-tooltip>
        <template #default="scope">
          {{ scope.row.auxiliaryTypeNames?.join('、') }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="数量" width="90">
        <template #default="scope">
          {{ scope.row.quantityAccounting ? scope.row.quantityUnit : '' }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="现金项" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.cash" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" width="100">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.status"
            :active-value="FMS_SUBJECT_STATUS.ENABLED"
            :disabled="!fmsStore.isAccountSetWritable || !checkPermi(['fms:config:subject:update'])"
            :inactive-value="FMS_SUBJECT_STATUS.DISABLED"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="190">
        <template #default="scope">
          <ElButton
            v-hasPermi="['fms:config:subject:update']"
            link
            type="primary"
            @click="handleForm(scope.row)"
            v-if="fmsStore.isAccountSetWritable"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['fms:config:subject:create']"
            link
            type="primary"
            @click="handleForm(undefined, scope.row)"
            v-if="fmsStore.isAccountSetWritable"
          >
            新增下级
          </ElButton>
          <ElButton
            v-hasPermi="['fms:config:subject:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-if="fmsStore.isAccountSetWritable"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 添加或修改科目 -->
  <FmsSubjectForm ref="formRef" @success="handleRefresh" />
  <!-- 科目导入 -->
  <FmsSubjectImportForm ref="importFormRef" @success="handleRefresh" />
</template>
