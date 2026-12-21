<!-- 跟进记录：关联联系人列表 -->
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/constants'

type FollowUpContact = {
  id: number // 联系人编号
  name?: string // 姓名
  mobile?: string // 手机号
  post?: string // 职位
  parentName?: string // 直属上级
  master?: boolean // 是否关键决策人
}

const props = defineProps<{
  contacts: FollowUpContact[] // 关联的联系人
}>()

const { push } = useRouter()

const formData = ref<FollowUpContact[]>([])

/** 移除联系人 */
function handleRemove(index: number) {
  formData.value.splice(index, 1)
}

/** 查看联系人详情 */
function handleDetail(id: number) {
  push({ name: 'CrmContactDetail', params: { id } })
}

watch(
  () => props.contacts,
  async (val) => {
    formData.value = val
  },
  { immediate: true }
)
</script>

<template>
  <ElTable :data="contacts" :show-overflow-tooltip="true" :stripe="true" height="150">
    <ElTableColumn label="姓名" fixed="left" align="center" prop="name">
      <template #default="scope">
        <ElLink type="primary" :underline="false" @click="handleDetail(scope.row.id)">
          {{ scope.row.name }}
        </ElLink>
      </template>
    </ElTableColumn>
    <ElTableColumn label="手机号" align="center" prop="mobile" />
    <ElTableColumn label="职位" align="center" prop="post" />
    <ElTableColumn label="直属上级" align="center" prop="parentName" />
    <ElTableColumn label="是否关键决策人" align="center" prop="master" min-width="100">
      <template #default="scope">
        <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.master" />
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" fixed="right" label="操作" width="130">
      <template #default="scope">
        <ElButton link type="danger" @click="handleRemove(scope.row.id)"> 移除</ElButton>
      </template>
    </ElTableColumn>
  </ElTable>
</template>
