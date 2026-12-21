<!-- 招聘渠道列表页 -->
<script lang="ts" setup>
import type { HrmRecruitChannelRespVO } from '@/api/hrm/recruit/channel'
import type { FormInstance } from 'element-plus'
import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { getRecruitChannelPage, updateRecruitChannelStatus } from '@/api/hrm/recruit/channel'

import RecruitChannelForm from './modules/recruit-channel-form.vue'
import RecruitChannelDeleteForm from './modules/recruit-channel-delete-form.vue'

defineOptions({ name: 'HrmRecruitChannel' })

const message = useMessage() // 消息弹窗

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<HrmRecruitChannelRespVO[]>([]) // 列表的数据
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: '',
  status: undefined
})
const queryFormRef = ref<FormInstance>() // 搜索的表单

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getRecruitChannelPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

const formRef = ref<InstanceType<typeof RecruitChannelForm>>() // 表单 Ref

/** 新增或编辑招聘渠道 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 修改招聘渠道状态 */
async function handleStatusChange(row: HrmRecruitChannelRespVO) {
  if (!row.id || row.status === undefined) {
    return
  }
  // 修改状态的二次确认
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm('确认要' + text + '招聘渠道"' + row.name + '"吗？')
    // 发起修改状态
    await updateRecruitChannelStatus({ id: row.id, status: row.status })
  } catch {
    // 取消后，恢复状态开关
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleRefresh()
}

const deleteFormRef = ref<InstanceType<typeof RecruitChannelDeleteForm>>() // 删除表单 Ref

/** 删除按钮操作 */
function openDeleteForm(channel: HrmRecruitChannelRespVO) {
  deleteFormRef.value?.open(channel)
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert title="【招聘】招聘管理" url="https://doc.iocoder.cn/hrm/recruit/" />

  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="渠道名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入渠道名称"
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
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['hrm:recruit:channel:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" stripe>
      <ElTableColumn label="渠道编号" align="center" prop="id" width="120" />
      <ElTableColumn label="渠道名称" align="center" prop="name" min-width="160" />
      <ElTableColumn label="系统内置" align="center" prop="systemFlag" width="100">
        <template #default="scope">
          <ElTag :type="scope.row.systemFlag ? 'success' : 'info'">
            {{ scope.row.systemFlag ? '是' : '否' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" prop="status" width="100">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :disabled="!checkPermi(['hrm:recruit:channel:update'])"
            :inactive-value="CommonStatusEnum.DISABLE"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="排序" align="center" prop="sort" width="90" />
      <ElTableColumn
        label="备注"
        align="center"
        prop="remark"
        min-width="180"
        show-overflow-tooltip
      />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="120" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['hrm:recruit:channel:update']"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="!scope.row.systemFlag"
            link
            type="danger"
            @click="openDeleteForm(scope.row)"
            v-hasPermi="['hrm:recruit:channel:delete']"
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

  <!-- 表单弹窗：添加/修改 -->
  <RecruitChannelForm ref="formRef" @success="handleRefresh" />
  <!-- 表单弹窗：删除 -->
  <RecruitChannelDeleteForm ref="deleteFormRef" @success="handleRefresh" />
</template>
