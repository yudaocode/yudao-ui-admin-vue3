<!-- 会员等级列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MemberLevelListReqVO, MemberLevelRespVO } from '@/api/member/level'

import { deleteLevel, getLevelList } from '@/api/member/level'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import LevelForm from './modules/form.vue'

defineOptions({ name: 'MemberLevel' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MemberLevelRespVO[]>([])
const queryParams = reactive<MemberLevelListReqVO>({
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof LevelForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getLevelList(queryParams)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑会员等级 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除会员等级 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteLevel(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="会员等级、积分、签到" url="https://doc.iocoder.cn/member/level/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="等级名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入等级名称"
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
        <ElButton @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['member:level:create']" type="primary" @click="handleForm()">
          <Icon icon="ep:plus" class="mr-5px" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" min-width="60" />
      <ElTableColumn label="等级图标" align="center" prop="icon" min-width="80">
        <template #default="scope">
          <ElImage
            :src="scope.row.icon"
            class="h-30px w-30px"
            :preview-src-list="[scope.row.icon]"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="等级背景图" align="center" prop="backgroundUrl" min-width="100">
        <template #default="scope">
          <ElImage
            :src="scope.row.backgroundUrl"
            class="h-30px w-30px"
            :preview-src-list="[scope.row.backgroundUrl]"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="等级名称" align="center" prop="name" min-width="100" />
      <ElTableColumn label="等级" align="center" prop="level" min-width="60" />
      <ElTableColumn label="升级经验" align="center" prop="experience" min-width="80" />
      <ElTableColumn label="享受折扣(%)" align="center" prop="discountPercent" min-width="110" />
      <ElTableColumn label="状态" align="center" prop="status" min-width="70">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        min-width="170"
      />
      <ElTableColumn label="操作" align="center" min-width="110px" fixed="right">
        <template #default="scope">
          <ElButton
            v-hasPermi="['member:level:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['member:level:delete']"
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
  <LevelForm ref="formRef" @success="handleRefresh" />
</template>
