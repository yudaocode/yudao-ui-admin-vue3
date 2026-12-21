<!-- 工资项列表页 -->
<script lang="ts" setup>
import type { HrmSalaryOptionRespVO } from '@/api/hrm/salary/config/option'
import { DICT_TYPE, HrmSalaryOptionType } from '@/utils/constants'
import { handleTree } from '@/utils/tree'
import {
  deleteSalaryOption,
  getSalaryOptionList,
  syncSalaryOption,
  updateSalaryOptionEnabled,
  updateSalaryOptionVisible
} from '@/api/hrm/salary/config/option'

import SalaryOptionForm from './modules/salary-option-form.vue'

defineOptions({ name: 'HrmSalaryOption' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const loading = ref(false) // 列表加载中
const list = ref<HrmSalaryOptionRespVO[]>([]) // 工资项树
const activeTab = ref('enterprise') // 当前工资项类型
const enterpriseOptionList = computed(
  () =>
    list.value
      .filter((item) => !item.systemFlag)
      .map((item) => ({
        ...item,
        children: item.enabled ? (item.children || []).filter((child) => child.enabled) : []
      })) // 企业可选项
)
const systemOptionList = computed(() => list.value.filter((item) => item.systemFlag)) // 系统默认项
const activeList = computed(() =>
  activeTab.value === 'enterprise' ? enterpriseOptionList.value : systemOptionList.value
) // 当前工资项树
const formRef = ref<InstanceType<typeof SalaryOptionForm>>() // 工资项表单

/** 是否为工资项分类 */
function isCategory(option: HrmSalaryOptionRespVO) {
  return !option.parentCode
}

/** 是否为可选分类 */
function isOptionalCategory(option: HrmSalaryOptionRespVO) {
  return isCategory(option) && !!option.templateId && !option.systemFlag
}

/** 是否为企业可选薪资项 */
function isEnterpriseOption(option: HrmSalaryOptionRespVO) {
  return !isCategory(option) && !option.systemFlag
}

/** 是否为系统标准薪资项 */
function isSystemStandardOption(option: HrmSalaryOptionRespVO) {
  return !isCategory(option) && !!option.templateId && option.systemFlag
}

/** 获得分类下已移除的标准薪资项 */
function getInactiveStandardOptions(category: HrmSalaryOptionRespVO) {
  const sourceCategory = list.value.find((item) => item.id === category.id)
  return (sourceCategory?.children || []).filter((item) => item.templateId && !item.enabled)
}

/** 查询工资表薪资项树 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSalaryOptionList()
    list.value = handleTree(data, 'code', 'parentCode')
  } finally {
    loading.value = false
  }
}

/** 打开新增表单 */
function openForm(parentCode: number) {
  formRef.value?.open(parentCode)
}

/** 添加薪资项 */
async function handleAddOption(command: number | string, category: HrmSalaryOptionRespVO) {
  // 1. 添加自定义薪资项
  if (command === 'custom') {
    openForm(category.code)
    return
  }
  // 2. 重新启用已移除的标准薪资项
  const option = getInactiveStandardOptions(category).find((item) => item.code === command)
  if (!option) {
    return
  }
  await updateSalaryOptionEnabled(option.id, true)
  message.success(t('common.createSuccess'))
  await handleRefresh()
}

/** 更新薪资项启用状态 */
async function handleUpdateEnabled(option: HrmSalaryOptionRespVO) {
  try {
    // 更新启用状态
    await updateSalaryOptionEnabled(option.id, option.enabled)
    message.success(t('common.updateSuccess'))
    await handleRefresh()
  } catch {
    // 更新失败时，恢复列表状态
    await handleRefresh()
  }
}

/** 更新薪资项显示状态 */
async function handleUpdateVisible(option: HrmSalaryOptionRespVO) {
  try {
    // 更新显示状态
    await updateSalaryOptionVisible(option.id, option.visible)
    message.success(t('common.updateSuccess'))
    await handleRefresh()
  } catch {
    // 更新失败时，恢复列表状态
    await handleRefresh()
  }
}

/** 同步标准薪资项 */
async function handleSync() {
  // 同步标准薪资项
  await syncSalaryOption()
  message.success('同步完成，已保留启用和显示设置；已移除的标准项可通过「添加薪资项」恢复')
  // 刷新列表
  await handleRefresh()
}

/** 删除企业可选薪资项 */
async function handleDelete(option: HrmSalaryOptionRespVO) {
  try {
    await message.delConfirm()
    // 标准薪资项仅停用，企业自定义薪资项直接删除
    if (option.templateId) {
      await updateSalaryOptionEnabled(option.id, false)
    } else {
      // 发起删除
      await deleteSalaryOption(option.id)
    }
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【薪资】计薪设置、薪资档案、月度工资、工资条"
    url="https://doc.iocoder.cn/hrm/salary/config/"
  />

  <!-- 列表 -->
  <ContentWrap>
    <div class="flex items-start justify-between">
      <ElTabs v-model="activeTab" class="flex-1">
        <ElTabPane label="企业可选项" name="enterprise" />
        <ElTabPane label="系统默认项" name="system" />
      </ElTabs>
      <ElButton
        v-hasPermi="['hrm:salary:option:update']"
        class="ml-16px"
        title="补齐并更新标准薪资项，保留已有项的启用和显示设置"
        @click="handleSync"
      >
        <Icon class="mr-5px" icon="ep:refresh" />同步标准薪资项
      </ElButton>
    </div>
    <ElTable
      v-loading="loading"
      :data="activeList"
      :tree-props="{ children: 'children' }"
      default-expand-all
      row-key="id"
    >
      <ElTableColumn label="薪资项" min-width="220" prop="name" show-overflow-tooltip />
      <ElTableColumn align="center" label="类型" width="100">
        <template #default="scope">
          <ElTag v-if="isCategory(scope.row)" type="info">分类</ElTag>
          <ElTag v-else-if="scope.row.templateId" type="warning">标准项</ElTag>
          <ElTag v-else>自定义项</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="加减类型" prop="type" width="100">
        <template #default="scope">
          <dict-tag
            v-if="!isCategory(scope.row) && scope.row.type !== HrmSalaryOptionType.CALCULATED"
            :type="DICT_TYPE.HRM_SALARY_OPTION_TYPE"
            :value="scope.row.type"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="计税" prop="taxEnabled" width="90">
        <template #default="scope">
          <dict-tag
            v-if="!isCategory(scope.row)"
            :type="DICT_TYPE.HRM_SALARY_YES_NO"
            :value="scope.row.taxEnabled ? 1 : 0"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        align="center"
        :label="activeTab === 'enterprise' ? '分类状态' : '显示状态'"
        width="100"
      >
        <template #default="scope">
          <ElSwitch
            v-if="activeTab === 'enterprise' && isOptionalCategory(scope.row)"
            v-model="scope.row.enabled"
            @change="handleUpdateEnabled(scope.row)"
          />
          <ElSwitch
            v-else-if="activeTab === 'system' && isSystemStandardOption(scope.row)"
            v-model="scope.row.visible"
            @change="handleUpdateVisible(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" min-width="180" prop="remark" show-overflow-tooltip />
      <ElTableColumn
        v-if="activeTab === 'enterprise'"
        align="center"
        fixed="right"
        label="操作"
        width="150"
      >
        <template #default="scope">
          <template v-if="isOptionalCategory(scope.row)">
            <ElDropdown
              v-if="scope.row.enabled"
              v-hasPermi="['hrm:salary:option:create']"
              trigger="click"
              @command="handleAddOption($event, scope.row)"
            >
              <ElButton link type="primary">
                <Icon class="mr-5px" icon="ep:plus" />添加薪资项
                <Icon class="ml-5px" icon="ep:arrow-down" />
              </ElButton>
              <template #dropdown>
                <ElDropdownMenu>
                  <ElDropdownItem
                    v-for="option in getInactiveStandardOptions(scope.row)"
                    :key="option.code"
                    :command="option.code"
                  >
                    {{ option.name }}
                  </ElDropdownItem>
                  <ElDropdownItem
                    command="custom"
                    :divided="getInactiveStandardOptions(scope.row).length > 0"
                  >
                    自定义薪资项
                  </ElDropdownItem>
                </ElDropdownMenu>
              </template>
            </ElDropdown>
          </template>
          <ElButton
            v-else-if="isEnterpriseOption(scope.row)"
            v-hasPermi="['hrm:salary:option:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 表单弹窗：新增 -->
  <SalaryOptionForm ref="formRef" @success="handleRefresh" />
</template>
