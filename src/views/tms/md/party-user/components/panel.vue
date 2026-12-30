<!-- 协同账号面板：货主、司机共用 -->
<script lang="ts" setup>
import type { TmsPartyUserRespVO } from '@/api/tms/md/party-user'

import { getPartyUserList, unbindPartyUser, updatePartyUserStatus } from '@/api/tms/md/party-user'
import { CommonStatusEnum, DICT_TYPE, TmsPartyTypeEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import PartyUserForm from './form.vue'

defineOptions({ name: 'TmsPartyUserPanel' })
const props = defineProps<{
  partyType: number // 协同方类型，参见 TmsPartyTypeEnum 枚举
  partyId: number // 协同方编号
}>()
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const loading = ref(false)
const list = ref<TmsPartyUserRespVO[]>([])
const formRef = ref<InstanceType<typeof PartyUserForm>>()
const isDriver = computed(() => props.partyType === TmsPartyTypeEnum.DRIVER)

/** 加载协同账号列表 */
async function loadList() {
  loading.value = true
  try {
    list.value = await getPartyUserList(props.partyType, props.partyId)
  } finally {
    loading.value = false
  }
}

/** 绑定协同账号 */
function handleForm() {
  return formRef.value?.open()
}

/** 变更成功后刷新，并通知父组件 */
async function handleSuccess() {
  await loadList()
  emit('change')
}

/** 修改协同账号状态 */
async function handleStatusChange(row: TmsPartyUserRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}「${row.nickname}」吗？`)
    // 发起修改状态
    await updatePartyUserStatus({ id: row.id, status: row.status })
    message.success(`${text}成功`)
  } catch {
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleSuccess()
}

/** 解绑协同账号 */
async function handleUnbind(row: TmsPartyUserRespVO) {
  try {
    await message.confirm(`确认解绑「${row.nickname}」吗？解绑后该账号立即无法访问协同端。`)
  } catch {
    return
  }
  // 发起解绑
  await unbindPartyUser(row.id)
  message.success('解绑成功')
  await handleSuccess()
}

watch(() => props.partyId, loadList, { immediate: true })
</script>

<template>
  <div>
    <div class="mb-12px flex justify-end">
      <ElButton
        v-if="!isDriver || list.length === 0"
        v-hasPermi="['tms:party-user:bind']"
        plain
        type="primary"
        @click="handleForm()"
      >
        <Icon class="mr-5px" icon="ep:plus" />
        绑定账号
      </ElButton>
    </div>
    <ElTable v-loading="loading" :data="list" border>
      <ElTableColumn align="center" label="登录账号" prop="username" width="130" />
      <ElTableColumn align="center" label="昵称" prop="nickname" min-width="110" />
      <ElTableColumn align="center" label="手机号" prop="mobile" width="130" />
      <ElTableColumn align="center" label="绑定状态" prop="status" width="100">
        <template #default="{ row }">
          <ElSwitch
            v-model="row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :disabled="!checkPermi(['tms:party-user:bind'])"
            :inactive-value="CommonStatusEnum.DISABLE"
            @change="handleStatusChange(row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="系统账号" prop="userStatus" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="row.userStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="绑定时间"
        prop="createTime"
        width="170"
      />
      <ElTableColumn align="center" fixed="right" label="操作" width="90">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['tms:party-user:bind']"
            link
            type="danger"
            @click="handleUnbind(row)"
          >
            解绑
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 表单弹窗 -->
    <PartyUserForm
      ref="formRef"
      :party-id="partyId"
      :party-type="partyType"
      @success="handleSuccess"
    />
  </div>
</template>
