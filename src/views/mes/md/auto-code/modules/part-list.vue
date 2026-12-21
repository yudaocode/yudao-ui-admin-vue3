<!-- 编码规则分段列表 -->
<script lang="ts" setup>
import type { MesMdAutoCodePartRespVO } from '@/api/mes/md/auto-code/part'

import { deleteAutoCodePart, getAutoCodePartListByRuleId } from '@/api/mes/md/auto-code/part'
import { DICT_TYPE } from '@/utils/constants'

import AutoCodePartForm from './part-form.vue'

defineOptions({ name: 'AutoCodePartList' })

const message = useMessage()
const { t } = useI18n()

const props = defineProps<{
  ruleId: number
}>()

const loading = ref(true)
const list = ref<MesMdAutoCodePartRespVO[]>([])
const formRef = ref<InstanceType<typeof AutoCodePartForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getAutoCodePartListByRuleId(props.ruleId)
  } finally {
    loading.value = false
  }
}

/** 新增或编辑编码规则分段 */
function handleForm(id?: number) {
  const maxSort = list.value.length > 0 ? Math.max(...list.value.map((item) => item.sort || 0)) : 0
  formRef.value?.open(id, props.ruleId, maxSort)
}

/** 删除编码规则分段 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteAutoCodePart(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <ElButton type="primary" plain @click="handleForm()" class="mb-10px">
      <Icon icon="ep:plus" class="mr-5px" /> 新增分段
    </ElButton>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="分段排序" align="center" prop="sort" width="80" />
      <ElTableColumn label="分段类型" align="center" prop="type" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_MD_AUTO_CODE_PART_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="分段长度" align="center" prop="length" width="80" />
      <ElTableColumn label="日期格式" align="center" prop="dateFormat" width="150" />
      <ElTableColumn label="固定字符" align="center" prop="fixCharacter" width="120" />
      <ElTableColumn label="流水号起始" align="center" prop="serialStartNo" width="100" />
      <ElTableColumn label="流水号步长" align="center" prop="serialStep" width="100" />
      <ElTableColumn label="是否循环" align="center" prop="cycleFlag" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.cycleFlag" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="循环方式" align="center" prop="cycleMethod" width="120">
        <template #default="scope">
          <DictTag
            v-if="scope.row.cycleFlag"
            :type="DICT_TYPE.MES_MD_AUTO_CODE_CYCLE_METHOD"
            :value="scope.row.cycleMethod"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="remark" show-overflow-tooltip />
      <ElTableColumn label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm(scope.row.id)"> 编辑 </ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)"> 删除 </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <AutoCodePartForm ref="formRef" @success="handleRefresh" />
</template>
