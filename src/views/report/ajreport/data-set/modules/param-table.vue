<!-- 数据集查询参数：参数表格 + JS 校验规则弹窗 -->
<script lang="ts" setup>
import type { AjDataSetParam } from '@/api/report/ajreport/data-set'
import { verifyDataSetParam } from '@/api/report/ajreport/data-set'
import { checkPermi } from '@/utils/permission'
import { AJ_DATA_SET_PERMISSION } from '@/utils/constants'
import {
  AJ_EDITOR_MODE,
  AJ_PARAM_TYPE_OPTIONS,
  AJ_VALIDATION_RULE_TEMPLATE
} from '@/views/report/ajreport/utils'

import ScriptEditor from './script-editor.vue'

defineOptions({ name: 'ReportAjDataSetParamTable' })

/** 参数行：nameLocked 表示分页参数名不可改，仅前端使用 */
type ParamRow = AjDataSetParam & { nameLocked?: boolean }

const props = defineProps<{
  setCode?: string // 数据集编码，校验规则时提交给脚本
}>()
const params = defineModel<ParamRow[]>({ required: true }) // 参数列表，由父组件持有

const message = useMessage()

const hasScript = computed(() => checkPermi([AJ_DATA_SET_PERMISSION.SCRIPT])) // 有脚本权限才能新增、修改 JS 校验规则

/**
 * 没有脚本权限时，带校验规则的参数不能改名、改类型、删除：后端按「参数名 + 规则 + 是否 sql 片段」比对脚本，改了保存会被拒。
 * 类型整体禁用，不单独放行普通类型之间的切换，保持简单
 */
function isRuleLocked(row: ParamRow) {
  return !hasScript.value && !!row.validationScript?.trim()
}

/** 新增参数 */
function addParam() {
  params.value.push({
    name: '',
    description: '',
    type: '',
    sampleValue: '',
    required: true,
    validationScript: '' // 默认空串，没有脚本权限的用户也能保存纯参数
  })
}

// ==================== JS 校验规则 ====================

const ruleDialogVisible = ref(false)
const ruleScript = ref('')
const ruleRow = ref<ParamRow>()

/** 打开参数校验规则弹窗 */
function openRuleEditor(row: ParamRow) {
  ruleRow.value = row
  // 只读用户看到的就是库里的内容；可编辑时空规则给出初始模板（同源）
  ruleScript.value = row.validationScript || (hasScript.value ? AJ_VALIDATION_RULE_TEMPLATE : '')
  ruleDialogVisible.value = true
}

/** 确认参数校验规则 */
function confirmRule() {
  if (ruleRow.value) {
    // 没改动的初始模板等价于不校验，存空串，避免每个参数都被当成带脚本
    ruleRow.value.validationScript =
      ruleScript.value.trim() === AJ_VALIDATION_RULE_TEMPLATE ? '' : ruleScript.value
  }
  ruleDialogVisible.value = false
}

/** 校验：用示例值跑一遍 JS 规则（需要脚本权限） */
async function verifyRule(row: ParamRow, validationScript: string | undefined) {
  if (!validationScript || !validationScript.trim()) {
    message.warning('请先填写校验规则')
    return
  }
  // 同源：整行参数提交，脚本里可以读 data.sampleItem、data.paramName 等
  const { id: _id, nameLocked: _nameLocked, ...param } = row
  const result = await verifyDataSetParam({
    ...param,
    setCode: props.setCode,
    validationScript
  })
  // 只有 false、null 算不通过；空串等其他返回值是替换后的参数值，算通过
  if (result === false || result === null || result === undefined) {
    message.warning('当前示例值校验不通过')
  } else {
    message.success('返回结果：' + result)
  }
}
</script>

<template>
  <el-button type="primary" plain class="mb-10px" @click="addParam">
    <Icon icon="ep:plus" class="mr-5px" /> 添加参数
  </el-button>
  <el-table :data="params" border>
    <el-table-column label="序号" type="index" align="center" width="60" />
    <el-table-column label="参数名" align="center" min-width="130">
      <template #default="{ row }">
        <el-input
          v-model="row.name"
          :disabled="row.nameLocked || isRuleLocked(row)"
          maxlength="50"
        />
      </template>
    </el-table-column>
    <el-table-column label="描述" align="center" min-width="130">
      <template #default="{ row }">
        <el-input v-model="row.description" maxlength="100" />
      </template>
    </el-table-column>
    <el-table-column label="数据类型" align="center" min-width="110">
      <template #default="{ row }">
        <el-select
          v-model="row.type"
          :disabled="isRuleLocked(row)"
          filterable
          allow-create
          default-first-option
          clearable
        >
          <el-option
            v-for="item in AJ_PARAM_TYPE_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </template>
    </el-table-column>
    <el-table-column label="示例值" align="center" min-width="130">
      <template #default="{ row }">
        <el-input v-model="row.sampleValue" maxlength="1080" />
      </template>
    </el-table-column>
    <el-table-column label="是否必填" align="center" width="90">
      <template #default="{ row }">
        <el-checkbox v-model="row.required" />
      </template>
    </el-table-column>
    <el-table-column label="校验" align="center" width="190">
      <template #default="{ row }">
        <el-button
          v-if="hasScript || row.validationScript"
          link
          type="primary"
          @click="openRuleEditor(row)"
        >
          {{ hasScript ? '校验规则' : '查看规则' }}
        </el-button>
        <el-button
          v-if="hasScript"
          link
          type="warning"
          :disabled="!row.validationScript"
          @click="verifyRule(row, row.validationScript)"
        >
          校验
        </el-button>
      </template>
    </el-table-column>
    <el-table-column label="操作" align="center" width="90">
      <template #default="{ row, $index }">
        <el-button
          link
          type="danger"
          :disabled="isRuleLocked(row)"
          @click="params.splice($index, 1)"
        >
          删除
        </el-button>
      </template>
    </el-table-column>
  </el-table>

  <!-- 参数的 JS 校验规则 -->
  <el-dialog
    v-model="ruleDialogVisible"
    :title="hasScript ? '自定义高级规则' : '自定义高级规则（只读）'"
    width="60%"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <ScriptEditor
      v-model="ruleScript"
      :mode="AJ_EDITOR_MODE.JAVASCRIPT"
      height="360px"
      :readonly="!hasScript"
    />
    <template #footer>
      <el-button v-if="hasScript" type="warning" @click="verifyRule(ruleRow!, ruleScript)">
        测试
      </el-button>
      <el-button v-if="hasScript" type="primary" @click="confirmRule">保 存</el-button>
      <el-button @click="ruleDialogVisible = false">{{ hasScript ? '取 消' : '关 闭' }}</el-button>
    </template>
  </el-dialog>
</template>
