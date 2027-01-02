<!-- 导入答卷：下载模板、上传文件，导入后展示结果汇总与失败明细 -->
<script lang="ts" setup>
import type { SurveyAnswerImportRespVO } from '@/api/survey/answer'

import { getSurveyAnswerImportTemplate, importSurveyAnswer } from '@/api/survey/answer'
import { ExcelImportForm } from '@/components/excel-import-form'

import { useDataContext } from '../use-data-context'

defineOptions({ name: 'SurveyDataAnswerImport' })
const emit = defineEmits<{
  success: []
}>()

const MAX_ROW_COUNT = 500 // 单次最多导入的行数

const { survey, surveyId } = useDataContext()

const resultVisible = ref(false)
const result = ref<SurveyAnswerImportRespVO>()
const importRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开弹窗 */
function open() {
  importRef.value?.open()
}

/** 展示导入结果 */
function handleSuccess(data: SurveyAnswerImportRespVO) {
  result.value = data
  resultVisible.value = true
  emit('success')
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <ExcelImportForm
    ref="importRef"
    title="导入答卷"
    :import-api="(file) => importSurveyAnswer(surveyId, file)"
    :template-api="() => getSurveyAnswerImportTemplate(surveyId)"
    :template-file-name="`${survey.title}-答卷导入模板.xlsx`"
    @success="handleSuccess"
  >
    <ElAlert
      type="info"
      show-icon
      :closable="false"
      :title="`按当前线上的 V${survey.version} 版本导入，每行一份答卷`"
      class="!mb-16px"
    >
      <div>单次最多 {{ MAX_ROW_COUNT }} 行，各行单独入库，失败的行不影响其它行</div>
      <div>
        附件、签名、矩阵、子表单等题型不支持导入，这类题目设为必填时，请使用「新增答卷」逐份补录
      </div>
      <div>「提交时间」选填，不能晚于当前时间，留空时使用导入的时间</div>
      <div>
        可直接上传本系统导出的 Excel，答卷编号、状态等固定列自动忽略，已作废的答卷也会导入为有效答卷
      </div>
      <div>同一文件重复上传时，已导入的行自动跳过；修改过的文件按新文件处理</div>
    </ElAlert>
  </ExcelImportForm>

  <!-- 结果汇总 -->
  <Dialog v-model="resultVisible" title="导入结果" width="600">
    <template v-if="result">
      <div class="mb-16px grid grid-cols-4 gap-12px">
        <div class="rounded-4px bg-[var(--el-fill-color-lighter)] p-12px">
          <div class="text-13px text-[var(--el-text-color-secondary)]">总行数</div>
          <div class="text-20px font-600">{{ result.totalCount }}</div>
        </div>
        <div class="rounded-4px bg-[var(--el-fill-color-lighter)] p-12px">
          <div class="text-13px text-[var(--el-text-color-secondary)]">成功</div>
          <div class="text-20px font-600">{{ result.successCount }}</div>
        </div>
        <div class="rounded-4px bg-[var(--el-fill-color-lighter)] p-12px">
          <div class="text-13px text-[var(--el-text-color-secondary)]">跳过</div>
          <div class="text-20px font-600">{{ result.skipCount }}</div>
        </div>
        <div class="rounded-4px bg-[var(--el-fill-color-lighter)] p-12px">
          <div class="text-13px text-[var(--el-text-color-secondary)]">失败</div>
          <div class="text-20px font-600">{{ result.failureCount }}</div>
        </div>
      </div>
      <ElAlert
        v-if="result.skipCount"
        type="info"
        show-icon
        :closable="false"
        :title="`该文件之前导入过，已跳过 ${result.skipCount} 行已导入的答卷`"
        class="!mb-12px"
      />
      <ElAlert
        v-if="result.ignoredHeads.length"
        type="info"
        show-icon
        :closable="false"
        :title="`以下列不支持导入，已忽略：${result.ignoredHeads.join('、')}`"
        class="!mb-12px"
      />
      <template v-if="result.failures.length">
        <ElAlert
          type="warning"
          show-icon
          :closable="false"
          title="成功的行已经入库，请只保留失败的行，修改后重新导入"
          class="!mb-12px"
        />
        <ElTable :data="result.failures" max-height="320">
          <ElTableColumn label="行号" prop="rowNum" width="100" />
          <ElTableColumn label="失败原因" prop="reason" min-width="240" />
        </ElTable>
      </template>
    </template>
    <template #footer>
      <ElButton type="primary" @click="resultVisible = false">知道了</ElButton>
    </template>
  </Dialog>
</template>
