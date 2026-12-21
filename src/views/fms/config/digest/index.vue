<!-- 常用摘要列表页 -->
<script lang="ts" setup>
import type { FmsDigestRespVO } from '@/api/fms/config/digest'

import { deleteDigest, getDigestList } from '@/api/fms/config/digest'
import { dateTimeColumnFormatter } from '@/utils/date'
import { useFmsStore } from '@/views/fms/store/fms'

import FmsDigestForm from './modules/form.vue'

defineOptions({ name: 'FmsDigest' })

const message = useMessage()
const { t } = useI18n()
const fmsStore = useFmsStore()

const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(true)
const list = ref<FmsDigestRespVO[]>([])
const formRef = ref<InstanceType<typeof FmsDigestForm>>()

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    list.value = []
    loading.value = false
    return
  }
  loading.value = true
  try {
    list.value = await getDigestList(accountSetId.value)
  } finally {
    loading.value = false
  }
}

/** 新增或编辑常用摘要 */
function handleForm(type: string, row?: FmsDigestRespVO) {
  if (!accountSetId.value) {
    return
  }
  formRef.value?.open(type, accountSetId.value, row)
}

/** 删除常用摘要 */
async function handleDelete(row: FmsDigestRespVO) {
  if (!accountSetId.value) {
    return
  }
  try {
    await message.confirm(`是否确认删除常用摘要“${row.content}”？`)
  } catch {
    return
  }
  // 发起删除
  await deleteDigest(accountSetId.value, row.id)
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
          v-hasPermi="['fms:config:digest:create']"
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
      <ElTableColumn label="摘要内容" prop="content" min-width="480" />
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
            v-hasPermi="['fms:config:digest:update']"
            v-if="fmsStore.isAccountSetWritable"
          >
            <Icon icon="ep:edit" />编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['fms:config:digest:delete']"
            v-if="fmsStore.isAccountSetWritable"
          >
            <Icon icon="ep:delete" />删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 添加或修改常用摘要对话框 -->
  <FmsDigestForm ref="formRef" @success="handleRefresh" />
</template>
