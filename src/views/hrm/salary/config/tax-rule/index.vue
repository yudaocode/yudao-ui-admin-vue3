<!-- 计税规则列表页 -->
<script lang="ts" setup>
import type { HrmSalaryTaxRuleRespVO } from '@/api/hrm/salary/config/tax-rule'
import { DICT_TYPE, HrmSalaryTaxCycleTypeOptions } from '@/utils/constants'
import { deleteSalaryTaxRule, getSalaryTaxRuleList } from '@/api/hrm/salary/config/tax-rule'

import SalaryTaxRuleForm from './modules/salary-tax-rule-form.vue'

defineOptions({ name: 'HrmSalaryTaxRule' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const loading = ref(false) // 列表加载中
const list = ref<HrmSalaryTaxRuleRespVO[]>([]) // 计税规则列表
const formRef = ref<InstanceType<typeof SalaryTaxRuleForm>>() // 计税规则表单

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getSalaryTaxRuleList()
  } finally {
    loading.value = false
  }
}

/** 新增或编辑计税规则 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除计税规则 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteSalaryTaxRule(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【薪资】计薪设置、薪资档案、月度工资、工资条"
    url="https://doc.iocoder.cn/hrm/salary/config/"
  />

  <!-- 操作栏 -->
  <ContentWrap>
    <ElButton
      v-hasPermi="['hrm:salary:tax-rule:create']"
      plain
      type="primary"
      @click="handleForm()"
    >
      <Icon class="mr-5px" icon="ep:plus" />新增计税规则
    </ElButton>
  </ContentWrap>

  <!-- 计税规则列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn
        label="方案名称"
        align="center"
        prop="name"
        min-width="180"
        show-overflow-tooltip
      />
      <ElTableColumn label="个税类型" align="center" prop="type" width="140">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_SALARY_TAX_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="计税周期" align="center" prop="cycleType" min-width="360">
        <template #default="scope">
          {{
            HrmSalaryTaxCycleTypeOptions.find((item) => item.value === scope.row.cycleType)?.label
          }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="是否计税" align="center" prop="taxEnabled" width="100">
        <template #default="scope">
          <ElTag
            v-if="scope.row.taxEnabled != null"
            :type="scope.row.taxEnabled ? 'success' : 'info'"
          >
            {{ scope.row.taxEnabled ? '是' : '否' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="起征点" align="center" prop="threshold" width="120">
        <template #default="scope">
          {{ scope.row.threshold == null ? '' : `${scope.row.threshold}元/月` }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="个税结果保留小数位" align="center" prop="decimalScale" width="170">
        <template #default="scope">
          {{ scope.row.decimalScale == null ? '' : `保留${scope.row.decimalScale}位小数` }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="适用薪资组" align="center" min-width="170">
        <template #default="scope"> {{ scope.row.usedGroupCount ?? 0 }}个薪资组正在使用 </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="140" fixed="right">
        <template #default="scope">
          <ElButton
            v-hasPermi="['hrm:salary:tax-rule:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['hrm:salary:tax-rule:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 计税规则表单 -->
  <SalaryTaxRuleForm ref="formRef" @success="handleRefresh" />
</template>
