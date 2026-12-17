<!-- 产品的物模型列表 -->
<script lang="ts" setup>
import type { IotProductRespVO } from '@/api/iot/product/product'
import type { IotThingModelPageReqVO, IotThingModelRespVO } from '@/api/iot/thing-model'

import { deleteThingModel, getThingModelPage } from '@/api/iot/thing-model'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { getDataTypeOptionsLabel, IOT_PROVIDE_KEY } from '@/views/iot/utils'

import { DataDefinition } from './components'
import ThingModelForm from './modules/form.vue'
import ThingModelTSL from './modules/tsl.vue'

defineOptions({ name: 'IoTThingModel' })

const { t } = useI18n()
const message = useMessage()

const loading = ref(true)
const list = ref<IotThingModelRespVO[]>([])
const total = ref(0)
const queryParams = reactive<IotThingModelPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  type: undefined,
  productId: -1
})
const formRef = ref<InstanceType<typeof ThingModelForm>>()
const tslRef = ref<InstanceType<typeof ThingModelTSL>>()

const product = inject<Ref<IotProductRespVO>>(IOT_PROVIDE_KEY.PRODUCT) // 注入产品信息

/** 刷新列表 */
async function handleRefresh() {
  // 未加载到产品时不发请求，产品编号为必填条件
  const productId = product?.value?.id
  if (!productId) {
    list.value = []
    total.value = 0
    loading.value = false
    return
  }
  loading.value = true
  try {
    queryParams.productId = productId
    const data = await getThingModelPage(queryParams)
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

/** 新增或编辑物模型 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 删除物模型 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteThingModel(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 查看物模型 TSL */
function openTSL() {
  tslRef.value?.open()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="功能类型" prop="name">
        <el-select
          v-model="queryParams.type"
          class="!w-240px"
          clearable
          placeholder="请选择功能类型"
          @change="handleQuery"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_THING_MODEL_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button
          v-hasPermi="['iot:thing-model:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          添加功能
        </el-button>
        <el-button v-hasPermi="['iot:thing-model:query']" plain type="success" @click="openTSL">
          TSL
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-tabs>
      <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
        <el-table-column align="center" label="功能类型" prop="type">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.IOT_THING_MODEL_TYPE" :value="scope.row.type" />
          </template>
        </el-table-column>
        <el-table-column align="center" label="功能名称" prop="name" />
        <el-table-column align="center" label="标识符" prop="identifier" />
        <el-table-column align="center" label="数据类型" prop="identifier">
          <template #default="{ row }">
            {{ getDataTypeOptionsLabel(row.property?.dataType) }}
          </template>
        </el-table-column>
        <el-table-column align="left" label="数据定义" prop="identifier">
          <template #default="{ row }">
            <DataDefinition :data="row" />
          </template>
        </el-table-column>
        <el-table-column align="center" label="操作">
          <template #default="scope">
            <el-button
              v-hasPermi="['iot:thing-model:update']"
              link
              type="primary"
              @click="handleForm(scope.row.id)"
            >
              编辑
            </el-button>
            <el-button
              v-hasPermi="['iot:thing-model:delete']"
              link
              type="danger"
              @click="handleDelete(scope.row.id)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </el-tabs>
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <ThingModelForm ref="formRef" @success="handleRefresh" />
  <ThingModelTSL ref="tslRef" />
</template>
