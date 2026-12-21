<!-- 邮箱账号列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MailAccountPageReqVO, MailAccountRespVO } from '@/api/system/mail/account'

import {
  deleteMailAccount,
  deleteMailAccountList,
  getMailAccountPage
} from '@/api/system/mail/account'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

import MailAccountForm from './modules/form.vue'

defineOptions({ name: 'SystemMailAccount' })

const { t } = useI18n()
const message = useMessage()

const loading = ref(false)
const total = ref(0)
const list = ref<MailAccountRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const queryParams = reactive<MailAccountPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  mail: '',
  username: ''
})
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof MailAccountForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMailAccountPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑邮箱账号 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除邮箱账号 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteMailAccount(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的邮箱账号编号 */
function handleRowCheckboxChange(rows: MailAccountRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除邮箱账号 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteMailAccountList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="邮件配置" url="https://doc.iocoder.cn/mail" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="邮箱" prop="mail">
        <ElInput
          v-model="queryParams.mail"
          placeholder="请输入邮箱"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="用户名" prop="username">
        <ElInput
          v-model="queryParams.username"
          placeholder="请输入用户名"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['system:mail-account:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['system:mail-account:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="邮箱" align="center" prop="mail" />
      <ElTableColumn label="用户名" align="center" prop="username" />
      <ElTableColumn label="SMTP 服务器域名" align="center" prop="host" />
      <ElTableColumn label="SMTP 服务器端口" align="center" prop="port" />
      <ElTableColumn label="是否开启 SSL" align="center" prop="sslEnable">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.sslEnable" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="是否开启 STARTTLS" align="center" prop="starttlsEnable">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.starttlsEnable" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['system:mail-account:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['system:mail-account:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <MailAccountForm ref="formRef" @success="handleRefresh" />
</template>
