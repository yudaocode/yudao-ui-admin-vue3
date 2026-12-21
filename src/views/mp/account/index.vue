<!-- 公众号账号列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MpAccountPageReqVO, MpAccountRespVO } from '@/api/mp/account'

import {
  clearAccountQuota,
  deleteAccount,
  generateAccountQrCode,
  getAccountPage
} from '@/api/mp/account'

import AccountForm from './modules/form.vue'

defineOptions({ name: 'MpAccount' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<MpAccountRespVO[]>([])
const queryParams = reactive<MpAccountPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  account: undefined,
  appId: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof AccountForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAccountPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑公众号账号 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除公众号账号 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteAccount(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 生成公众号二维码 */
async function handleGenerateQrCode(row: MpAccountRespVO) {
  try {
    await message.confirm('是否确认生成公众号账号编号为"' + row.name + '"的二维码?')
  } catch {
    return
  }
  // 发起生成二维码
  await generateAccountQrCode(row.id)
  message.success('生成二维码成功')
  // 刷新列表
  await handleRefresh()
}

/** 清空公众号 API 配额 */
async function handleCleanQuota(row: MpAccountRespVO) {
  try {
    await message.confirm('是否确认清空生成公众号账号编号为"' + row.name + '"的 API 配额?')
  } catch {
    return
  }
  // 发起清空 API 配额
  await clearAccountQuota(row.id)
  message.success('清空 API 配额成功')
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="公众号接入" url="https://doc.iocoder.cn/mp/account/" />

  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</ElButton>
        <ElButton type="primary" @click="handleForm()" v-hasPermi="['mp:account:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="名称" align="center" prop="name" />
      <ElTableColumn label="微信号" align="center" prop="account" width="180" />
      <ElTableColumn label="appId" align="center" prop="appId" width="180" />
      <ElTableColumn label="服务器地址(URL)" align="center" prop="appId" width="360">
        <template #default="scope">
          {{ 'http://服务端地址/admin-api/mp/open/' + scope.row.appId }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="二维码" align="center" prop="qrCodeUrl">
        <template #default="scope">
          <img
            v-if="scope.row.qrCodeUrl"
            :src="scope.row.qrCodeUrl"
            alt="二维码"
            style="display: inline-block; height: 100px"
          />
          <ElButton
            link
            type="primary"
            @click="handleGenerateQrCode(scope.row)"
            v-hasPermi="['mp:account:qr-code']"
          >
            生成二维码
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="remark" />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mp:account:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mp:account:delete']"
          >
            删除
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleCleanQuota(scope.row)"
            v-hasPermi="['mp:account:clear-quota']"
          >
            清空 API 配额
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

  <!-- 对话框(添加 / 修改) -->
  <AccountForm ref="formRef" @success="handleRefresh" />
</template>
