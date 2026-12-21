<!-- 车间新增、编辑和详情表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesMdWorkshopRespVO, MesMdWorkshopSaveReqVO } from '@/api/mes/md/workstation/workshop'
import type { UserSimpleRespVO } from '@/api/system/user'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createWorkshop, getWorkshop, updateWorkshop } from '@/api/mes/md/workstation/workshop'
import { getSimpleUserList } from '@/api/system/user'
import {
  DICT_TYPE,
  CommonStatusEnum,
  BarcodeBizTypeEnum,
  MesAutoCodeRuleCode
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

defineOptions({ name: 'WorkshopForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const isDetail = computed(() => formType.value === 'detail')
const dialogTitle = computed(() => {
  const titles: Record<string, string> = {
    create: '新增车间',
    update: '编辑车间',
    detail: '查看车间'
  }
  return titles[formType.value] || formType.value
})
const userList = ref<UserSimpleRespVO[]>([])
const defaultData: Partial<MesMdWorkshopRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  area: undefined,
  chargeUserId: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: undefined
}
const formData = ref<Partial<MesMdWorkshopRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '车间编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '车间名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 查看条码 */
function handleBarcode() {
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id!,
    BarcodeBizTypeEnum.WORKSHOP,
    formData.value.code,
    formData.value.name
  )
}

/** 生成车间编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.MD_WORKSHOP_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 加载用户列表
  userList.value = await getSimpleUserList()
  if (!id) {
    return
  }
  // 修改时，设置数据
  formLoading.value = true
  try {
    const data = await getWorkshop(id)
    if (!data) {
      message.warning('记录不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesMdWorkshopSaveReqVO
    if (formType.value === 'create') {
      await createWorkshop(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateWorkshop(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="700px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="车间编码" prop="code">
            <el-input
              v-model="formData.code"
              placeholder="请输入车间编码"
              :disabled="formType === 'update'"
            >
              <template v-if="formType === 'create'" #append>
                <el-button @click="generateCode"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="车间名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入车间名称" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="12">
          <el-form-item label="面积" prop="area">
            <el-input-number
              v-model="formData.area"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="负责人" prop="chargeUserId">
            <el-select
              v-model="formData.chargeUserId"
              placeholder="请选择负责人"
              clearable
              class="!w-1/1"
            >
              <el-option
                v-for="user in userList"
                :key="user.id"
                :label="user.nickname"
                :value="user.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="12">
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="formData.status">
              <el-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button v-if="isDetail && formData.id" type="primary" plain @click="handleBarcode">
        查看条码
      </el-button>
      <el-button v-if="!isDetail" @click="submitForm" type="primary" :disabled="formLoading">
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <!-- 条码详情弹窗（详情模式下展示） -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
