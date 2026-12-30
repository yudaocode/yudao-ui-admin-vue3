<!-- 收藏按钮：用于考试、题库 -->
<script lang="ts" setup>
import { updateFavorite } from '@/api/exam/portal/favorite'

defineOptions({ name: 'ExamFavoriteButton' })

const props = defineProps<{
  bizId: number // 业务编号，即考试编号或题库编号
  bizType: number // 业务类型，参见 ExamFavoriteBizTypeEnum 枚举
  favorite?: boolean // 是否已收藏
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage() // 消息弹窗

const loading = ref(false) // 是否提交中
const title = computed(() => (props.favorite ? '取消收藏' : '收藏')) // 按钮提示

/** 收藏、取消收藏 */
async function handleUpdate() {
  const favorite = !props.favorite
  loading.value = true
  try {
    await updateFavorite({ bizType: props.bizType, bizId: props.bizId, favorite })
    message.success(favorite ? '已收藏' : '已取消收藏')
    emit('success')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <ElButton
    :aria-label="title"
    :disabled="loading"
    :title="title"
    :type="favorite ? 'warning' : 'info'"
    link
    @click="handleUpdate"
  >
    <Icon :icon="favorite ? 'ep:star-filled' : 'ep:star'" :size="18" />
  </ElButton>
</template>
