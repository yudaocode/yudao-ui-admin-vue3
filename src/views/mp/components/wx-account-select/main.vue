<script lang="ts" setup>
import type { MpAccountSimpleRespVO } from '@/api/mp/account'
import { getSimpleAccountList } from '@/api/mp/account'
import { useTagsViewStore } from '@/store/modules/tagsView'

defineOptions({ name: 'WxAccountSelect' })

const emit = defineEmits<{
  change: [id: number, name: string]
}>()

const message = useMessage()
const { delView } = useTagsViewStore()
const { push, currentRoute } = useRouter()

const account: MpAccountSimpleRespVO = reactive({
  id: -1,
  name: ''
})
const accountList = ref<MpAccountSimpleRespVO[]>([])

/** 查询公众号列表，并默认选中第一个 */
async function handleQuery() {
  accountList.value = await getSimpleAccountList()
  if (accountList.value.length == 0) {
    message.error('未配置公众号，请在【公众号管理 -> 账号管理】菜单，进行配置')
    delView(unref(currentRoute))
    await push({ name: 'MpAccount' })
    return
  }
  // 默认选中第一个
  if (accountList.value.length > 0) {
    account.id = accountList.value[0].id
    if (account.id) {
      account.name = accountList.value[0].name
      emit('change', account.id, account.name)
    }
  }
}

/** 切换公众号 */
function onChanged(id?: number) {
  const found = accountList.value.find((v) => v.id === id)
  if (account.id) {
    account.name = found ? found.name : ''
    emit('change', account.id, account.name)
  }
}

/** 初始化 */
onMounted(() => {
  handleQuery()
})
</script>

<template>
  <el-select v-model="account.id" placeholder="请选择公众号" class="!w-240px" @change="onChanged">
    <el-option v-for="item in accountList" :key="item.id" :label="item.name" :value="item.id" />
  </el-select>
</template>
