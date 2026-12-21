<!-- 邮件模板列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MailAccountSimpleRespVO } from '@/api/system/mail/account'
import type { MailTemplatePageReqVO, MailTemplateRespVO } from '@/api/system/mail/template'

import { getSimpleMailAccountList } from '@/api/system/mail/account'
import {
  deleteMailTemplate,
  deleteMailTemplateList,
  getMailTemplatePage
} from '@/api/system/mail/template'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import MailTemplateForm from './modules/form.vue'
import MailTemplateSendForm from './modules/send-form.vue'

defineOptions({ name: 'SystemMailTemplate' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const total = ref(0)
const list = ref<MailTemplateRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const queryParams = reactive<MailTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: '',
  name: '',
  accountId: undefined,
  status: undefined,
  createTime: []
})
const checkedIds = ref<number[]>([])
const accountList = ref<MailAccountSimpleRespVO[]>([])
const formRef = ref<InstanceType<typeof MailTemplateForm>>()
const sendFormRef = ref<InstanceType<typeof MailTemplateSendForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMailTemplatePage(queryParams)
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

/** 新增或编辑邮件模板 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除邮件模板 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteMailTemplate(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的邮件模板编号 */
function handleRowCheckboxChange(rows: MailTemplateRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除邮件模板 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteMailTemplateList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 测试发送邮件 */
function handleSend(id: number) {
  return sendFormRef.value?.open(id)
}

/** 获取邮箱账号名称 */
function getAccountMail(accountId: number) {
  const account = accountList.value.find((account) => account.id === accountId)
  return account?.mail || ''
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 加载邮箱账号选项
  accountList.value = await getSimpleMailAccountList()
})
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
      label-width="150px"
    >
      <ElFormItem label="模板编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入模板编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="模板名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入模板名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="邮箱账号" prop="accountId">
        <ElSelect
          v-model="queryParams.accountId"
          placeholder="请选择邮箱账号"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="account in accountList"
            :key="account.id"
            :value="account.id!"
            :label="account.mail"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="开启状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择开启状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          type="daterange"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['system:mail-template:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" />新增
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['system:mail-template:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" />批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn
        label="模板编码"
        align="center"
        prop="code"
        width="120"
        :show-overflow-tooltip="true"
      />
      <ElTableColumn
        label="模板名称"
        align="center"
        prop="name"
        width="120"
        :show-overflow-tooltip="true"
      />
      <ElTableColumn
        label="模板标题"
        align="center"
        prop="title"
        width="150"
        :show-overflow-tooltip="true"
      />
      <ElTableColumn
        label="模板内容"
        align="center"
        prop="content"
        min-width="200"
        :show-overflow-tooltip="true"
      />
      <ElTableColumn label="邮箱账号" align="center" prop="accountId" width="200">
        <template #default="scope">
          {{ getAccountMail(scope.row.accountId) }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="发送人名称"
        align="center"
        prop="nickname"
        width="120"
        :show-overflow-tooltip="true"
      />
      <ElTableColumn label="开启状态" align="center" prop="status" width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="210" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['system:mail-template:update']"
          >
            修改
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleSend(scope.row.id)"
            v-hasPermi="['system:mail-template:send-mail']"
          >
            测试
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['system:mail-template:delete']"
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
  <MailTemplateForm ref="formRef" @success="handleRefresh" />
  <!-- 测试发送弹窗 -->
  <MailTemplateSendForm ref="sendFormRef" />
</template>
