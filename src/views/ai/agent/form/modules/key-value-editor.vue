<!-- AI Agent 编排台的键值编辑：一行一组名称、值，用于鉴权请求头、Nacos 连接参数 -->
<script setup lang="ts">
defineOptions({ name: 'AiAgentKeyValueEditor' })

const props = withDefaults(
  defineProps<{
    keyOptions?: string[] // 名称的可选项；不传时自由输入
    secretKeys?: string[] // 值按密码展示的名称；传 ['*'] 表示全部
    keyPlaceholder?: string
    valuePlaceholder?: string
    addText?: string
    max?: number // 最多几行
  }>(),
  {
    keyOptions: undefined,
    secretKeys: () => [],
    keyPlaceholder: '名称',
    valuePlaceholder: '值',
    addText: '添加',
    max: 20
  }
)

const modelValue = defineModel<Record<string, string>>() // 键值；没有填名称的行不计入，由 validate 拦截
const rows = ref<{ key: string; value: string }[]>([]) // 编辑中的行，保留顺序与空行

/** 行转成键值：名称、值按原样，空名称不计入 */
function toValue() {
  const value: Record<string, string> = {}
  rows.value.forEach((row) => {
    if (row.key) {
      value[row.key] = row.value ?? ''
    }
  })
  return value
}

/** 校验名称：名称、值都没填的行忽略，其余行的名称不能为空、不能重复；值由表单规则校验。返回第一个错误 */
function validate() {
  for (const [index, row] of rows.value.entries()) {
    if (!row.key && !row.value) {
      continue
    }
    if (!row.key?.trim()) {
      return `请填写第 ${index + 1} 行的名称，或者删除这一行`
    }
    if (rows.value.findIndex((item) => item.key === row.key) !== index) {
      return `名称 ${row.key} 重复，请修改或删除`
    }
  }
  return undefined
}

/** 行变更时同步键值 */
function emitValue() {
  modelValue.value = toValue()
}

/** 外部赋值（加载详情、切换类型）时重建行；自己发出的变更不重建，避免打断输入 */
watch(
  modelValue,
  (value) => {
    if (JSON.stringify(value ?? {}) === JSON.stringify(toValue())) {
      return
    }
    rows.value = Object.entries(value ?? {}).map(([key, item]) => ({ key, value: item }))
  },
  { immediate: true, deep: true }
)

/** 值是否按密码展示 */
function isSecret(key: string) {
  return props.secretKeys.includes('*') || props.secretKeys.includes(key?.trim())
}

/** 添加一行 */
function addRow() {
  rows.value.push({ key: '', value: '' })
}

/** 删除一行 */
function removeRow(index: number) {
  rows.value.splice(index, 1)
  emitValue()
}

/** 供父组件按行校验名称 */
defineExpose({ validate })
</script>

<template>
  <div class="w-1/1">
    <div v-for="(row, index) in rows" :key="index" class="mb-8px flex items-center gap-8px">
      <el-select
        v-if="keyOptions"
        v-model="row.key"
        filterable
        :placeholder="keyPlaceholder"
        class="!w-180px flex-shrink-0"
        @change="emitValue"
      >
        <el-option
          v-for="option in keyOptions"
          :key="option"
          :label="option"
          :value="option"
          :disabled="rows.some((item) => item !== row && item.key === option)"
        />
      </el-select>
      <el-input
        v-else
        v-model="row.key"
        :placeholder="keyPlaceholder"
        maxlength="100"
        class="!w-180px flex-shrink-0"
        @input="emitValue"
      />
      <el-input
        v-model="row.value"
        :placeholder="valuePlaceholder"
        maxlength="2000"
        :type="isSecret(row.key) ? 'password' : 'text'"
        :show-password="isSecret(row.key)"
        autocomplete="new-password"
        @input="emitValue"
      />
      <el-button
        link
        type="danger"
        :aria-label="`删除第 ${index + 1} 行`"
        @click="removeRow(index)"
      >
        <Icon icon="ep:delete" />
      </el-button>
    </div>
    <el-button plain size="small" :disabled="rows.length >= max" @click="addRow">
      <Icon icon="ep:plus" class="mr-5px" /> {{ addText }}
    </el-button>
  </div>
</template>
