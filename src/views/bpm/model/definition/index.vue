<!-- 流程定义列表页 -->
<script lang="ts" setup>
import type {
  BpmProcessDefinitionPageReqVO,
  BpmProcessDefinitionRespVO
} from '@/api/bpm/definition'

import { getProcessDefinitionPage } from '@/api/bpm/definition'
import { useFormCreate } from '@/plugins/form-create'
import { DICT_TYPE, BpmModelFormType } from '@/utils/constants'
import { setPreviewConfAndFields } from '@/components/form-create'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'BpmProcessDefinition' })

useFormCreate() // 按需安装 form-create，需在渲染表单之前

const { push } = useRouter()
const { query } = useRoute()

const loading = ref(true)
const total = ref(0)
const list = ref<BpmProcessDefinitionRespVO[]>([])
const queryParams = reactive<BpmProcessDefinitionPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  key: typeof query.key === 'string' ? query.key : undefined // 路由参数只接受单个流程标识
})
const formDetailVisible = ref(false)
const formDetailPreview = ref({
  rule: [],
  option: {}
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProcessDefinitionPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 查看表单详情：流程表单弹窗预览，业务表单跳转其创建页 */
async function handleFormDetail(row: any) {
  if (row.formType == BpmModelFormType.NORMAL) {
    // 设置表单
    setPreviewConfAndFields(formDetailPreview, row.formConf, row.formFields)
    // 弹窗打开
    formDetailVisible.value = true
  } else {
    await push({
      path: row.formCustomCreatePath
    })
  }
}

/** 恢复流程模型 */
async function openModelForm(id?: string) {
  await push({
    name: 'BpmModelUpdate',
    params: { id, type: 'definition' }
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="工作流手册" url="https://doc.iocoder.cn/bpm/" />

  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="定义编号" align="center" prop="id" min-width="250" />
      <ElTableColumn label="流程名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="流程图标" align="center" min-width="50">
        <template #default="{ row }">
          <ElImage v-if="row.icon" :src="row.icon" class="h-24px w-24pxrounded" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="可见范围" prop="startUserIds" min-width="100">
        <template #default="{ row }">
          <ElText v-if="!row.startUsers?.length"> 全部可见 </ElText>
          <ElText v-else-if="row.startUsers.length === 1">
            {{ row.startUsers[0].nickname }}
          </ElText>
          <ElText v-else>
            <ElTooltip
              class="box-item"
              effect="dark"
              placement="top"
              :content="row.startUsers.map((user: any) => user.nickname).join('、')"
            >
              {{ row.startUsers[0].nickname }}等 {{ row.startUsers.length }} 人可见
            </ElTooltip>
          </ElText>
        </template>
      </ElTableColumn>
      <ElTableColumn label="流程类型" prop="modelType" min-width="120">
        <template #default="{ row }">
          <DictTag :value="row.modelType" :type="DICT_TYPE.BPM_MODEL_TYPE" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="表单信息" prop="formType" min-width="150">
        <template #default="scope">
          <ElButton
            v-if="scope.row.formType === BpmModelFormType.NORMAL"
            type="primary"
            link
            @click="handleFormDetail(scope.row)"
          >
            <span>{{ scope.row.formName }}</span>
          </ElButton>
          <ElButton
            v-else-if="scope.row.formType === BpmModelFormType.CUSTOM"
            type="primary"
            link
            @click="handleFormDetail(scope.row)"
          >
            <span>{{ scope.row.formCustomCreatePath }}</span>
          </ElButton>
          <label v-else>暂无表单</label>
        </template>
      </ElTableColumn>
      <ElTableColumn label="流程版本" align="center" min-width="80">
        <template #default="scope">
          <ElTag>v{{ scope.row.version }}</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="部署时间"
        align="center"
        prop="deploymentTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="openModelForm(scope.row.id)"
            v-hasPermi="['bpm:model:update']"
          >
            恢复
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

  <!-- 表单详情弹窗 -->
  <Dialog title="表单详情" v-model="formDetailVisible" width="800">
    <form-create :rule="formDetailPreview.rule" :option="formDetailPreview.option" />
  </Dialog>
</template>

<style lang="scss" scoped>
.flow-icon {
  display: flex;
  width: 38px;
  height: 38px;
  margin-right: 10px;
  background-color: var(--el-color-primary);
  border-radius: 0.25rem;
  align-items: center;
  justify-content: center;
}
</style>
