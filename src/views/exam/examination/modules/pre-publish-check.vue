<!-- 考前体检：发布前逐项检查，没有阻断项才能发布；也可以只查看体检结果 -->
<script lang="ts" setup>
import type { ExamExaminationRespVO, ExamPrePublishCheckRespVO } from '@/api/exam/examination'

import { getExamPrePublishCheck, publishExam } from '@/api/exam/examination'
import { ExamPrePublishCheckLevelEnum } from '@/utils/constants'

defineOptions({ name: 'ExamPrePublishCheck' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const LEVEL_STYLES: Record<number, { icon: string; color: string }> = {
  [ExamPrePublishCheckLevelEnum.PASS]: {
    icon: 'ep:circle-check-filled',
    color: 'var(--el-color-success)'
  },
  [ExamPrePublishCheckLevelEnum.WARN]: {
    icon: 'ep:warning-filled',
    color: 'var(--el-color-warning)'
  },
  [ExamPrePublishCheckLevelEnum.ERROR]: {
    icon: 'ep:circle-close-filled',
    color: 'var(--el-color-danger)'
  }
} // 检查级别的图标与颜色

const dialogVisible = ref(false)
const title = computed(() => (publishMode.value ? '发布考试' : '考前体检'))
const loading = ref(false)
const publishLoading = ref(false)
const publishMode = ref(false) // 是否为发布模式；否则只查看体检结果
const exam = ref<ExamExaminationRespVO>()
const checkResult = ref<ExamPrePublishCheckRespVO>()

/** 打开弹窗 */
async function open(row: ExamExaminationRespVO, publish = false) {
  exam.value = row
  publishMode.value = publish
  checkResult.value = undefined
  dialogVisible.value = true
  loading.value = true
  try {
    checkResult.value = await getExamPrePublishCheck(row.id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 确认发布 */
async function handlePublish() {
  if (!exam.value || !checkResult.value?.passable) {
    return
  }
  publishLoading.value = true
  try {
    const userCount = await publishExam(exam.value.id)
    message.success(`发布成功，已生成 ${userCount} 名考生`)
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    publishLoading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="600">
    <div v-loading="loading" class="min-h-200px">
      <div class="mb-10px font-bold">{{ exam?.name }}</div>
      <template v-if="checkResult">
        <ElAlert
          v-if="!checkResult.passable"
          :closable="false"
          :title="publishMode ? '存在阻断项，请先修复后再发布' : '存在阻断项'"
          show-icon
          type="error"
        />
        <ElAlert
          v-else-if="publishMode"
          :closable="false"
          show-icon
          title="体检通过，发布后将按参考范围生成考生名单"
          type="success"
        />
        <ElAlert v-else :closable="false" show-icon title="体检通过，没有阻断项" type="success" />
        <div
          v-for="item in checkResult.items"
          :key="item.code"
          class="flex items-start gap-10px border-b border-b-[var(--el-border-color-lighter)] border-b-solid py-12px"
        >
          <Icon
            :color="LEVEL_STYLES[item.level]?.color"
            :icon="LEVEL_STYLES[item.level]?.icon"
            :size="18"
            class="flex-none"
          />
          <span class="w-120px flex-none">{{ item.name }}</span>
          <span
            :style="
              item.level === ExamPrePublishCheckLevelEnum.PASS
                ? undefined
                : { color: LEVEL_STYLES[item.level]?.color }
            "
            class="min-w-0 flex-1 break-words text-[var(--el-text-color-secondary)]"
          >
            {{ item.message }}
          </span>
        </div>
      </template>
    </div>
    <template #footer>
      <template v-if="publishMode">
        <ElButton
          v-hasPermi="['exam:examination:publish']"
          :disabled="loading || !checkResult?.passable"
          :loading="publishLoading"
          type="primary"
          @click="handlePublish"
        >
          确认发布
        </ElButton>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
      <ElButton v-else @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
