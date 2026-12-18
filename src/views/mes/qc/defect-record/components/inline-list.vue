<!-- 缺陷记录内联编辑列表（通用组件，供 IQC/IPQC/OQC/RQC 各模块复用） -->
<script lang="ts" setup>
import type {
  MesQcDefectRecordPageReqVO,
  MesQcDefectRecordRespVO
} from '@/api/mes/qc/defect-record'

import {
  createDefectRecord,
  deleteDefectRecord,
  getDefectRecordPage,
  updateDefectRecord
} from '@/api/mes/qc/defect-record'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

/** 缺陷记录内联编辑弹窗（通用组件，供 IQC/IPQC/OQC/RQC 各模块复用） */
defineOptions({ name: 'DefectRecordInlineList' })

const props = defineProps<{
  formType?: string // 表单类型：update - 编辑；detail - 详情（只读）
}>()

const emit = defineEmits<{
  refresh: []
}>() // 通知父组件刷新行统计

const message = useMessage()
const { t } = useI18n()

const isDetail = computed(() => props.formType === 'detail')
const dialogVisible = ref(false)
const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

// 当前操作的参数（通过 open 方法传入）
const qcType = ref<number>(0) // 检验类型：MesQcTypeEnum
const qcId = ref<number>(0) // 检验单 ID
const lineId = ref<number>(0) // 检验行 ID

const queryParams = reactive<MesQcDefectRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  qcType: undefined,
  qcId: undefined,
  lineId: undefined
})

/** 打开弹窗 */
async function open(type: number, id: number, line: number) {
  qcType.value = type
  qcId.value = id
  lineId.value = line
  queryParams.pageNo = 1
  dialogVisible.value = true
  await handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  if (!qcId.value || !lineId.value) {
    return
  }
  queryParams.qcType = qcType.value
  queryParams.qcId = qcId.value
  queryParams.lineId = lineId.value
  loading.value = true
  try {
    const data = await getDefectRecordPage(queryParams)
    list.value = data.list.map((item: MesQcDefectRecordRespVO) => ({ ...item, editing: false }))
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 新增行 */
function handleAdd() {
  list.value.unshift({
    id: undefined,
    qcType: qcType.value,
    qcId: qcId.value,
    lineId: lineId.value,
    name: '',
    level: undefined,
    quantity: 1,
    remark: '',
    editing: true,
    isNew: true
  })
}

/** 编辑行 */
function handleEdit(row: any) {
  row._backup = { ...row }
  row.editing = true
}

/** 保存行 */
async function handleSave(row: any) {
  // 校验必填
  if (!row.name) {
    message.warning('缺陷描述不能为空')
    return
  }
  if (!row.level) {
    message.warning('缺陷等级不能为空')
    return
  }
  try {
    if (row.isNew) {
      await createDefectRecord(row)
      message.success(t('common.createSuccess'))
    } else {
      await updateDefectRecord(row)
      message.success(t('common.updateSuccess'))
    }
    await handleRefresh()
    emit('refresh')
  } catch {}
}

/** 取消编辑 */
function handleCancel(row: any, index: number) {
  if (row.isNew) {
    list.value.splice(index, 1)
  } else {
    Object.assign(row, row._backup)
    row.editing = false
  }
}

/** 删除缺陷记录 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteDefectRecord(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
    emit('refresh')
  } catch {}
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="缺陷记录" v-model="dialogVisible" width="900px">
    <div class="overflow-hidden">
      <!-- 新增按钮 -->
      <el-row v-if="!isDetail" class="mb-10px">
        <el-button type="primary" plain @click="handleAdd" v-hasPermi="['mes:qc-defect:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增缺陷
        </el-button>
      </el-row>

      <!-- 内联编辑表格 -->
      <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
        <el-table-column label="缺陷描述" align="center" min-width="200">
          <template #default="scope">
            <el-input
              v-if="scope.row.editing"
              v-model="scope.row.name"
              type="textarea"
              :autosize="{ minRows: 1, maxRows: 4 }"
              placeholder="请输入缺陷描述"
            />
            <span v-else>{{ scope.row.name }}</span>
          </template>
        </el-table-column>
        <el-table-column label="缺陷等级" align="center" width="140">
          <template #default="scope">
            <el-select v-if="scope.row.editing" v-model="scope.row.level" placeholder="请选择">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_DEFECT_LEVEL)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
            <DictTag v-else :type="DICT_TYPE.MES_DEFECT_LEVEL" :value="scope.row.level" />
          </template>
        </el-table-column>
        <el-table-column label="缺陷数量" align="center" width="120">
          <template #default="scope">
            <el-input-number
              v-if="scope.row.editing"
              v-model="scope.row.quantity"
              :min="1"
              controls-position="right"
              class="!w-1/1"
            />
            <span v-else>{{ scope.row.quantity }}</span>
          </template>
        </el-table-column>
        <el-table-column label="备注" align="center" min-width="150">
          <template #default="scope">
            <el-input
              v-if="scope.row.editing"
              v-model="scope.row.remark"
              placeholder="请输入备注"
            />
            <span v-else>{{ scope.row.remark }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="!isDetail" label="操作" align="center" width="130" fixed="right">
          <template #default="scope">
            <template v-if="scope.row.editing">
              <el-button link type="success" @click="handleSave(scope.row)">保存</el-button>
              <el-button link type="info" @click="handleCancel(scope.row, scope.$index)">
                取消
              </el-button>
            </template>
            <template v-else>
              <el-button
                link
                type="primary"
                @click="handleEdit(scope.row)"
                v-hasPermi="['mes:qc-defect:update']"
              >
                编辑
              </el-button>
              <el-button
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
                v-hasPermi="['mes:qc-defect:delete']"
              >
                删除
              </el-button>
            </template>
          </template>
        </el-table-column>
      </el-table>
      <!-- 分页 -->
      <Pagination
        :total="total"
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        @pagination="handleRefresh"
      />
    </div>
  </Dialog>
</template>
