<script lang="ts" setup>
import type { MpAccountSimpleRespVO } from '@/api/mp/account'

import { getSimpleAccountList } from '@/api/mp/account'
import { useTagsViewStore } from '@/store/modules/tagsView'

defineOptions({ name: 'MpAccountSelect' })

const props = withDefaults(
  defineProps<{
    autoSelect?: boolean // 首次加载且未选值时，自动选中第一个公众号
  }>(),
  {
    autoSelect: false
  }
)
const emit = defineEmits<{
  change: [id: number, name: string]
}>()
const modelValue = defineModel<number>() // 公众号账号的编号

const message = useMessage()
const { delView } = useTagsViewStore()
const { push, currentRoute } = useRouter()

const accountList = ref<MpAccountSimpleRespVO[]>([])

/** 加载公众号选项，按需选中第一个 */
async function loadAccountOptions() {
  accountList.value = await getSimpleAccountList()
  if (accountList.value.length === 0) {
    message.error('未配置公众号，请在【公众号管理 -> 账号管理】菜单，进行配置')
    delView(unref(currentRoute))
    await push({ name: 'MpAccount' })
    return
  }
  if (props.autoSelect && modelValue.value == null) {
    const id = accountList.value[0].id
    modelValue.value = id
    handleChange(id)
  }
}

/** 切换公众号 */
function handleChange(id?: number) {
  if (!id) {
    return
  }
  const name = accountList.value.find((item) => item.id === id)?.name ?? ''
  emit('change', id, name)
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return accountList.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(loadAccountOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-model="modelValue" placeholder="请选择公众号" class="!w-240px" @change="handleChange">
    <ElOption v-for="item in accountList" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
