<!-- OAuth2 访问令牌列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { OAuth2AccessTokenPageReqVO, OAuth2AccessTokenRespVO } from '@/api/system/oauth2/token'

import { deleteOAuth2Token, getOAuth2TokenPage } from '@/api/system/oauth2/token'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'SystemTokenClient' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<OAuth2AccessTokenRespVO[]>([])
const queryParams = reactive<OAuth2AccessTokenPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  userType: undefined,
  clientId: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOAuth2TokenPage(queryParams)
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

/** 强制退出访问令牌对应的用户 */
async function handleForceLogout(accessToken: string) {
  try {
    await message.confirm('是否要强制退出用户')
  } catch {
    return
  }
  // 发起删除
  await deleteOAuth2Token(accessToken)
  message.success(t('common.success'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="OAuth 2.0（SSO 单点登录)" url="https://doc.iocoder.cn/oauth2/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="90px"
    >
      <ElFormItem label="用户编号" prop="userId">
        <ElInput
          v-model="queryParams.userId"
          placeholder="请输入用户编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="用户类型" prop="userType">
        <ElSelect
          v-model="queryParams.userType"
          placeholder="请选择用户类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.USER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="客户端编号" prop="clientId">
        <ElInput
          v-model="queryParams.clientId"
          placeholder="请输入客户端编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="访问令牌" align="center" prop="accessToken" width="300" />
      <ElTableColumn label="刷新令牌" align="center" prop="refreshToken" width="300" />
      <ElTableColumn label="用户编号" align="center" prop="userId" />
      <ElTableColumn label="用户类型" align="center" prop="userType">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.USER_TYPE" :value="scope.row.userType" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="过期时间"
        align="center"
        prop="expiresTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="danger"
            @click="handleForceLogout(scope.row.accessToken)"
            v-hasPermi="['system:oauth2-token:delete']"
          >
            强退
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
</template>
