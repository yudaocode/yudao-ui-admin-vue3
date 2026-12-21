<!-- 邮箱服务列表页 -->
<script setup lang="ts">
import type { OaMailProviderRespVO } from '@/api/oa/mail/provider'
import type { FormInstance } from 'element-plus'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { deleteMailProvider, getMailProviderList } from '@/api/oa/mail/provider'

import MailProviderForm from './modules/mail-provider-form.vue'

defineOptions({ name: 'OaMailProvider' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const loading = ref(false) // 列表加载状态
const list = ref<OaMailProviderRespVO[]>([]) // 邮箱服务配置列表

const queryParams = reactive({
  name: '',
  status: undefined as number | undefined
}) // 查询参数
const queryFormRef = ref<FormInstance>() // 搜索的表单

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMailProviderList()
    list.value = data.filter(
      (item) =>
        item.name.toLowerCase().includes(queryParams.name.trim().toLowerCase()) &&
        (!Number.isInteger(queryParams.status) || item.status === queryParams.status)
    )
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const formRef = ref<InstanceType<typeof MailProviderForm>>() // 表单 Ref
/** 新增或编辑邮件服务配置 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除邮件服务配置 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteMailProvider(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert title="【办公】企业邮箱" url="https://doc.iocoder.cn/oa/mail/" />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="68px"
      class="-mb-15px"
    >
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton
          v-hasPermi="['oa:mail-provider:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="名称" prop="name" min-width="160" />
      <ElTableColumn label="IMAP 服务器" min-width="220">
        <template #default="{ row }">{{ row.imap.host }}:{{ row.imap.port }}</template>
      </ElTableColumn>
      <ElTableColumn label="SMTP 服务器" min-width="220">
        <template #default="{ row }">{{ row.smtp.host }}:{{ row.smtp.port }}</template>
      </ElTableColumn>
      <ElTableColumn label="状态" width="100">
        <template #default="{ row }">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="140">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['oa:mail-provider:update']"
            type="primary"
            link
            @click="handleForm(row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-hasPermi="['oa:mail-provider:delete']"
            type="danger"
            link
            @click="handleDelete(row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 新增 / 修改弹窗 -->
  <MailProviderForm ref="formRef" @success="handleRefresh" />
</template>
