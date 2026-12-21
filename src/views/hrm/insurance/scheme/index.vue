<!-- 社保方案列表页 -->
<script lang="ts" setup>
import type { HrmInsuranceSchemeRespVO } from '@/api/hrm/insurance/scheme'
import { deleteInsuranceScheme, getInsuranceSchemeList } from '@/api/hrm/insurance/scheme'
import { formatHrmMoney } from '@/views/hrm/utils'

import InsuranceSchemeForm from './modules/insurance-scheme-form.vue'

defineOptions({ name: 'HrmInsuranceScheme' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const list = ref<HrmInsuranceSchemeRespVO[]>([]) // 参保方案列表
const formRef = ref<InstanceType<typeof InsuranceSchemeForm>>() // 参保方案表单 Ref

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getInsuranceSchemeList()
  } finally {
    loading.value = false
  }
}

/** 新增或编辑参保方案 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除参保方案 */
async function handleDelete(id?: number) {
  if (!id) {
    return
  }
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteInsuranceScheme(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert title="【社保】社保管理" url="https://doc.iocoder.cn/hrm/insurance/" />

  <ContentWrap>
    <div class="mb-16px flex justify-end">
      <ElButton
        v-hasPermi="['hrm:insurance:scheme:create']"
        plain
        type="primary"
        @click="handleForm()"
      >
        <Icon icon="ep:plus" class="mr-5px" />新建参保方案
      </ElButton>
    </div>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn label="方案名称" prop="name" min-width="180" />
      <ElTableColumn label="参保城市" prop="areaName" min-width="180" />
      <ElTableColumn align="right" label="个人社保" width="120">
        <template #default="scope">
          {{ formatHrmMoney(scope.row.personalInsuranceAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="公司社保" width="120">
        <template #default="scope">
          {{ formatHrmMoney(scope.row.corporateInsuranceAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="个人公积金" width="120">
        <template #default="scope">
          {{ formatHrmMoney(scope.row.personalProvidentFundAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="公司公积金" width="120">
        <template #default="scope">
          {{ formatHrmMoney(scope.row.corporateProvidentFundAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="使用人数" prop="useCount" width="100" />
      <ElTableColumn align="center" label="历史月记录" prop="monthRecordCount" width="110" />
      <ElTableColumn align="center" fixed="right" label="操作" width="140">
        <template #default="scope">
          <ElButton
            v-hasPermi="['hrm:insurance:scheme:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['hrm:insurance:scheme:delete']"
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

  <InsuranceSchemeForm ref="formRef" @success="handleRefresh" />
</template>
