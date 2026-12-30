<!-- 公众号粉丝选择器：按昵称远程搜索 -->
<script lang="ts" setup>
import type { MpUserRespVO } from '@/api/mp/user'

import { getUserPage } from '@/api/mp/user'

defineOptions({ name: 'MpUserSelect' })

const props = defineProps<{
  accountId?: number // 所属公众号编号，未传时没有选项
}>()

const modelValue = defineModel<number>() // 公众号粉丝编号

const loading = ref(false)
const list = ref<MpUserRespVO[]>([]) // 当前关键字匹配的粉丝

/** 按昵称查询粉丝，只取前 20 条 */
async function getUserList(nickname?: string) {
  const accountId = props.accountId
  if (!accountId) {
    list.value = []
    return
  }
  loading.value = true
  try {
    const data = await getUserPage({
      pageNo: 1,
      pageSize: 20,
      accountId,
      nickname: nickname || undefined
    })
    // 公众号已切换时丢弃旧响应
    if (accountId === props.accountId) {
      list.value = data.list || []
    }
  } finally {
    loading.value = false
  }
}

/** 获取粉丝的显示文本：没有昵称时显示 openid */
function getUserLabel(user: MpUserRespVO) {
  return user.nickname || user.openid
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  const user = list.value.find((item) => item.id === id)
  return user ? getUserLabel(user) : ''
}

/** 监听公众号变化，重新加载粉丝 */
watch(
  () => props.accountId,
  () => getUserList(),
  { immediate: true }
)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :loading="loading"
    :remote-method="getUserList"
    filterable
    placeholder="请输入用户昵称搜索"
    remote
    reserve-keyword
  >
    <ElOption v-for="item in list" :key="item.id" :label="getUserLabel(item)" :value="item.id" />
  </ElSelect>
</template>
