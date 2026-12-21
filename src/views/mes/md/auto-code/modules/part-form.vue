<!-- 编码规则分段新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesMdAutoCodePartRespVO,
  MesMdAutoCodePartSaveReqVO
} from '@/api/mes/md/auto-code/part'

import {
  createAutoCodePart,
  getAutoCodePart,
  updateAutoCodePart
} from '@/api/mes/md/auto-code/part'
import { DICT_TYPE, MesAutoCodePartTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'AutoCodePartForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}编码规则分段`)
const formLoading = ref(false)
const defaultData: Partial<MesMdAutoCodePartRespVO> = {
  id: undefined,
  ruleId: undefined,
  sort: 1,
  type: undefined,
  length: undefined,
  dateFormat: undefined,
  fixCharacter: undefined,
  serialStartNo: undefined,
  serialStep: undefined,
  cycleFlag: false,
  cycleMethod: undefined,
  remark: undefined
}
const formData = ref<Partial<MesMdAutoCodePartRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  sort: [{ required: true, message: '分段排序不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '分段类型不能为空', trigger: 'change' }],
  length: [{ required: true, message: '分段长度不能为空', trigger: 'blur' }],
  dateFormat: [{ required: true, message: '日期格式不能为空', trigger: 'change' }],
  fixCharacter: [{ required: true, message: '固定字符不能为空', trigger: 'blur' }],
  serialStartNo: [{ required: true, message: '流水号起始值不能为空', trigger: 'blur' }],
  serialStep: [{ required: true, message: '流水号步长不能为空', trigger: 'blur' }],
  cycleMethod: [{ required: true, message: '循环方式不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number, ruleId?: number, maxSort?: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.ruleId = ruleId
  // 如果是新增，且传入了 maxSort，则设置默认的排序为 maxSort + 1
  if (maxSort) {
    formData.value.sort = maxSort + 1
  }
  // 如果是修改，直接通过 id 查询
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getAutoCodePart(id)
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
    const data = formData.value as MesMdAutoCodePartSaveReqVO
    if (formData.value.id) {
      await updateAutoCodePart(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createAutoCodePart(data)
      message.success(t('common.createSuccess'))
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
  <Dialog :title="title" v-model="dialogVisible" width="800px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="分段排序" prop="sort">
            <ElInputNumber
              v-model="formData.sort"
              placeholder="请输入分段排序"
              :min="1"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="分段长度" prop="length">
            <ElInputNumber
              v-model="formData.length"
              placeholder="请输入分段长度"
              :min="1"
              :max="50"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="分段类型" prop="type">
            <ElSelect v-model="formData.type" placeholder="请选择分段类型" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_MD_AUTO_CODE_PART_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <!-- 当前日期类型 -->
        <template v-if="formData.type === MesAutoCodePartTypeEnum.DATE">
          <ElCol :span="24">
            <ElFormItem label="日期格式" prop="dateFormat">
              <ElSelect v-model="formData.dateFormat" placeholder="请选择日期格式" class="!w-1/1">
                <ElOption label="yyyy" value="yyyy" />
                <ElOption label="yyyyMM" value="yyyyMM" />
                <ElOption label="yyyyMMdd" value="yyyyMMdd" />
                <ElOption label="yyyyMMddHH" value="yyyyMMddHH" />
                <ElOption label="yyyyMMddHHmm" value="yyyyMMddHHmm" />
              </ElSelect>
            </ElFormItem>
          </ElCol>
        </template>
        <!-- 固定字符类型 -->
        <template v-if="formData.type === MesAutoCodePartTypeEnum.FIX">
          <ElCol :span="24">
            <ElFormItem label="固定字符" prop="fixCharacter">
              <ElInput v-model="formData.fixCharacter" placeholder="请输入固定字符" />
            </ElFormItem>
          </ElCol>
        </template>
        <!-- 流水号类型 -->
        <template v-if="formData.type === MesAutoCodePartTypeEnum.SERIAL">
          <ElCol :span="24">
            <ElFormItem label="流水号起始值" prop="serialStartNo">
              <ElInputNumber
                v-model="formData.serialStartNo"
                placeholder="请输入流水号起始值"
                :min="1"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="24">
            <ElFormItem label="流水号步长" prop="serialStep">
              <ElInputNumber
                v-model="formData.serialStep"
                placeholder="请输入流水号步长"
                :min="1"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="24">
            <ElFormItem label="是否循环" prop="cycleFlag">
              <ElSwitch v-model="formData.cycleFlag" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="24" v-if="formData.cycleFlag">
            <ElFormItem label="循环方式" prop="cycleMethod">
              <ElSelect v-model="formData.cycleMethod" placeholder="请选择循环方式" class="!w-1/1">
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.MES_MD_AUTO_CODE_CYCLE_METHOD)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
        </template>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
