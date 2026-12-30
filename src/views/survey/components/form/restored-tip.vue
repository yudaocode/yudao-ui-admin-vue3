<!-- 恢复草稿或回填上次答卷后的提示 -->
<script lang="ts" setup>
defineOptions({ name: 'SurveyRestoredTip' })

const props = defineProps<{
  source?: string // 恢复来源：cloud 云端草稿，last_answer 上次答卷，其它为本机草稿
}>()

const emit = defineEmits<{ close: []; restart: [] }>()

const LOCAL_TEXT = '已恢复上次在本机填写的内容，手机号、证件号等信息不会保存，请重新填写'
const SOURCE_TEXTS: Record<string, string> = {
  cloud: '已恢复您在云端暂存的草稿，换设备登录也可继续填写',
  last_answer: '已自动回填您上次提交的答卷内容，核对修改后可直接提交'
}

const message = useMessage()

const text = computed(() => SOURCE_TEXTS[props.source ?? ''] ?? LOCAL_TEXT)

/** 清空已填内容，重新填写 */
async function handleRestart() {
  try {
    await message.confirm('重新填写会清空已填写的内容，是否继续？')
  } catch {
    return
  }
  emit('restart')
}
</script>

<template>
  <div class="restored-tip" role="status">
    <span class="restored-tip__text">{{ text }}</span>
    <ElButton link type="primary" @click="handleRestart">重新填写</ElButton>
    <ElButton link @click="emit('close')">知道了</ElButton>
  </div>
</template>

<style lang="scss" scoped>
.restored-tip {
  display: flex;
  max-width: 800px;
  padding: 8px 16px;
  margin: 0 auto;
  font-size: 13px;
  color: var(--survey-text);
  background: var(--survey-surface);
  border-bottom: 1px solid var(--survey-border);
  box-sizing: border-box;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 12px;

  &__text {
    min-width: 200px;
    flex: 1;
  }

  .el-button + .el-button {
    margin-left: 0;
  }
}
</style>
