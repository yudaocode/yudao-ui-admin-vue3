<!-- 签到规则列表页 -->
<script lang="ts" setup>
import type { MemberSignInConfigRespVO } from '@/api/member/signin/config'

import { deleteSignInConfig, getSignInConfigList } from '@/api/member/signin/config'
import { DICT_TYPE } from '@/utils/constants'

import SignInConfigForm from './modules/form.vue'

defineOptions({ name: 'SignInConfig' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MemberSignInConfigRespVO[]>([])
const formRef = ref<InstanceType<typeof SignInConfigForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getSignInConfigList()
  } finally {
    loading.value = false
  }
}

/** 新增或编辑签到规则 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除签到规则 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteSignInConfig(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="会员等级、积分、签到" url="https://doc.iocoder.cn/member/level/" />

  <!-- 操作栏 -->
  <ContentWrap>
    <ElButton
      v-hasPermi="['point:sign-in-config:create']"
      type="primary"
      plain
      @click="handleForm()"
    >
      <Icon icon="ep:plus" class="mr-5px" />
      新增
    </ElButton>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn
        label="签到天数"
        align="center"
        prop="day"
        :formatter="(_, __, cellValue) => ['第', cellValue, '天'].join(' ')"
      />
      <ElTableColumn label="奖励积分" align="center" prop="point" />
      <ElTableColumn label="奖励经验" align="center" prop="experience" />
      <ElTableColumn label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            v-hasPermi="['point:sign-in-config:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['point:sign-in-config:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <SignInConfigForm ref="formRef" @success="handleRefresh" />
</template>
