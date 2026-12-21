<!-- 凭证字列表页 -->
<script lang="ts" setup>
import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'

import { deleteVoucherWord, getVoucherWordList } from '@/api/fms/config/voucher-word'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { useFmsStore } from '@/views/fms/store/fms'

import FmsVoucherWordForm from './modules/form.vue'

defineOptions({ name: 'FmsVoucherWord' })

const message = useMessage()
const { t } = useI18n()
const fmsStore = useFmsStore()

const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(true)
const list = ref<FmsVoucherWordRespVO[]>([])
const formRef = ref<InstanceType<typeof FmsVoucherWordForm>>()

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    list.value = []
    loading.value = false
    return
  }
  loading.value = true
  try {
    list.value = await getVoucherWordList(accountSetId.value)
  } finally {
    loading.value = false
  }
}

/** 新增或编辑凭证字 */
function handleForm(type: string, row?: FmsVoucherWordRespVO) {
  if (!accountSetId.value) {
    return
  }
  formRef.value?.open(type, accountSetId.value, row)
}

/** 删除凭证字 */
async function handleDelete(row: FmsVoucherWordRespVO) {
  if (!accountSetId.value) {
    return
  }
  if (row.defaultStatus) {
    message.error('默认凭证字不允许删除')
    return
  }
  try {
    await message.confirm(`是否确认删除凭证字“${row.name}”？`)
  } catch {
    return
  }
  // 发起删除
  await deleteVoucherWord(accountSetId.value, row.id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

watch(accountSetId, handleRefresh)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【设置】凭证字、常用摘要、凭证模板"
    url="https://doc.iocoder.cn/fms/config/voucher/"
  />
  <!-- 操作工作栏 -->
  <ContentWrap>
    <ElForm class="-mb-15px" :inline="true">
      <ElFormItem>
        <ElButton
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['fms:config:voucher-word:create']"
          v-if="fmsStore.isAccountSetWritable"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" stripe>
      <ElTableColumn label="凭证字" prop="name" min-width="180" />
      <ElTableColumn label="打印标题" prop="printTitle" min-width="260" />
      <ElTableColumn label="是否默认" align="center" width="130">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.defaultStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" align="center" width="160">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row)"
            v-hasPermi="['fms:config:voucher-word:update']"
            v-if="fmsStore.isAccountSetWritable"
          >
            <Icon icon="ep:edit" />编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['fms:config:voucher-word:delete']"
            v-if="fmsStore.isAccountSetWritable"
          >
            <Icon icon="ep:delete" />删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 添加或修改凭证字对话框 -->
  <FmsVoucherWordForm ref="formRef" @success="handleRefresh" />
</template>
