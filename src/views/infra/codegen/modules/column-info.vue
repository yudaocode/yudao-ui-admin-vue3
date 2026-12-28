<script lang="ts" setup>
import type { CodegenColumnRespVO } from '@/api/infra/codegen'
import type { DictTypeSimpleRespVO } from '@/api/system/dict/type'

import { Refresh } from '@element-plus/icons-vue'

import { getSimpleDictTypeList } from '@/api/system/dict/type'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'InfraCodegenColumInfoForm' })

const props = defineProps<{
  columns?: CodegenColumnRespVO[] // 字段定义，由编辑页加载后传入
}>()

const formData = ref<CodegenColumnRespVO[]>([])
const tableHeight = document.documentElement.scrollHeight - 350 + 'px'
const dictOptions = ref<(DictTypeSimpleRespVO & { disabled: boolean })[]>()

/** 加载字典类型选项 */
async function getDictOptions() {
  dictOptions.value = buildStatusOptions(await getSimpleDictTypeList())
}

watch(
  () => props.columns,
  (columns) => {
    if (!columns) {
      return
    }
    formData.value = columns
  },
  {
    deep: true,
    immediate: true
  }
)

/** 初始化 */
onMounted(getDictOptions)
</script>

<template>
  <ElTable ref="dragTable" :data="formData" :max-height="tableHeight" row-key="columnId">
    <ElTableColumn
      :show-overflow-tooltip="true"
      label="字段列名"
      min-width="10%"
      prop="columnName"
    />
    <ElTableColumn label="字段描述" min-width="10%">
      <template #default="scope">
        <ElInput v-model="scope.row.columnComment" />
      </template>
    </ElTableColumn>
    <ElTableColumn :show-overflow-tooltip="true" label="物理类型" min-width="10%" prop="dataType" />
    <ElTableColumn label="Java类型" min-width="11%">
      <template #default="scope">
        <ElSelect v-model="scope.row.javaType">
          <ElOption label="Long" value="Long" />
          <ElOption label="String" value="String" />
          <ElOption label="Integer" value="Integer" />
          <ElOption label="Double" value="Double" />
          <ElOption label="BigDecimal" value="BigDecimal" />
          <ElOption label="LocalDateTime" value="LocalDateTime" />
          <ElOption label="Boolean" value="Boolean" />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="java属性" min-width="10%">
      <template #default="scope">
        <ElInput v-model="scope.row.javaField" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="插入" min-width="4%">
      <template #default="scope">
        <ElCheckbox v-model="scope.row.createOperation" false-value="false" true-value="true" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="编辑" min-width="4%">
      <template #default="scope">
        <ElCheckbox v-model="scope.row.updateOperation" false-value="false" true-value="true" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="列表" min-width="4%">
      <template #default="scope">
        <ElCheckbox v-model="scope.row.listOperationResult" false-value="false" true-value="true" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="查询" min-width="4%">
      <template #default="scope">
        <ElCheckbox v-model="scope.row.listOperation" false-value="false" true-value="true" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="查询方式" min-width="10%">
      <template #default="scope">
        <ElSelect v-model="scope.row.listOperationCondition">
          <ElOption label="=" value="=" />
          <ElOption label="!=" value="!=" />
          <ElOption label=">" value=">" />
          <ElOption label=">=" value=">=" />
          <ElOption label="<" value="<" />
          <ElOption label="<=" value="<=" />
          <ElOption label="LIKE" value="LIKE" />
          <ElOption label="BETWEEN" value="BETWEEN" />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="允许空" min-width="5%">
      <template #default="scope">
        <ElCheckbox v-model="scope.row.nullable" false-value="false" true-value="true" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="显示类型" min-width="12%">
      <template #default="scope">
        <ElSelect v-model="scope.row.htmlType">
          <ElOption label="文本框" value="input" />
          <ElOption label="文本域" value="textarea" />
          <ElOption label="下拉框" value="select" />
          <ElOption label="单选框" value="radio" />
          <ElOption label="复选框" value="checkbox" />
          <ElOption label="日期控件" value="datetime" />
          <ElOption label="图片上传" value="imageUpload" />
          <ElOption label="文件上传" value="fileUpload" />
          <ElOption label="富文本控件" value="editor" />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="字典类型" min-width="12%">
      <template #default="scope">
        <ElSelect
          v-model="scope.row.dictType"
          :value-on-clear="''"
          clearable
          filterable
          placeholder="请选择"
        >
          <template #header>
            <div class="flex justify-end">
              <ElPopover class="box-item" content="加载最新字典" placement="top-start">
                <template #reference>
                  <ElButton :icon="Refresh" size="small" circle @click="getDictOptions" class="" />
                </template>
              </ElPopover>
            </div>
          </template>
          <ElOption
            v-for="dict in dictOptions"
            :key="dict.id"
            :label="dict.name"
            :value="dict.type"
            :disabled="dict.disabled"
          />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="示例" min-width="10%">
      <template #default="scope">
        <ElInput v-model="scope.row.example" />
      </template>
    </ElTableColumn>
  </ElTable>
</template>
