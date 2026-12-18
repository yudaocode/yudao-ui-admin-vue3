<!-- 流程表单设计页 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { BpmFormSaveReqVO } from '@/api/bpm/form'

import { useRoute } from 'vue-router'

import FcDesigner from '@form-create/designer'

import { createForm, getForm, updateForm } from '@/api/bpm/form'
import {
  useFormCreateDesigner,
  encodeConf,
  encodeFields,
  setConfAndFields
} from '@/components/form-create'
import { useFcDesigner } from '@/plugins/form-create/designer'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'BpmFormEditor' })

useFcDesigner() // 按需安装表单设计器，需在渲染设计器之前

const { t } = useI18n()
const message = useMessage()
const route = useRoute()
const { push, currentRoute } = useRouter()
const { query } = useRoute()
const { delView } = useTagsViewStore()

const isCopy = query.type === 'copy' // 是否复制：加载来源表单后按新增保存
const needId = isCopy || query.type === 'update' || query.id !== undefined

const designerConfig = ref({
  switchType: [], // 是否可以切换组件类型,或者可以相互切换的字段
  autoActive: true, // 是否自动选中拖入的组件
  useTemplate: false, // 是否生成vue2语法的模板组件
  formOptions: {
    form: {
      labelWidth: '100px' // 设置默认的 label 宽度为 100px
    }
  }, // 定义表单配置默认值
  fieldReadonly: false, // 配置field是否可以编辑
  hiddenDragMenu: false, // 隐藏拖拽操作按钮
  hiddenDragBtn: false, // 隐藏拖拽按钮
  hiddenMenu: [], // 隐藏部分菜单
  hiddenItem: [], // 隐藏部分组件
  hiddenItemConfig: {}, // 隐藏组件的部分配置项
  disabledItemConfig: {}, // 禁用组件的部分配置项
  showSaveBtn: false, // 是否显示保存按钮
  showConfig: true, // 是否显示右侧的配置界面
  showBaseForm: true, // 是否显示组件的基础配置表单
  showControl: true, // 是否显示组件联动
  showPropsForm: true, // 是否显示组件的属性配置表单
  showEventForm: true, // 是否显示组件的事件配置表单
  showValidateForm: true, // 是否显示组件的验证配置表单
  showFormConfig: true, // 是否显示表单配置
  showInputData: true, // 是否显示录入按钮
  showDevice: true, // 是否显示多端适配选项
  appendConfigData: [] // 定义渲染规则所需的formData
})
const designer = ref<InstanceType<typeof FcDesigner>>()
useFormCreateDesigner(designer) // 表单设计器增强
const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<BpmFormSaveReqVO>>({
  name: '',
  status: CommonStatusEnum.ENABLE,
  remark: ''
})
const formRules = reactive<FormRules<BpmFormSaveReqVO>>({
  name: [{ required: true, message: '表单名不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '开启状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开保存弹窗 */
function handleSave() {
  const valid = isCopy ? !!parseId(query.id) : !needId || !!formData.value.id
  if (!valid) {
    message.warning('参数错误，表单不能为空！')
    return
  }
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as BpmFormSaveReqVO
    data.conf = encodeConf(designer) // 表单配置
    data.fields = encodeFields(designer) // 表单字段
    if (!data.id) {
      await createForm(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateForm(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    close()
  } finally {
    formLoading.value = false
  }
}

/** 关闭当前页并返回流程表单列表 */
function close() {
  delView(unref(currentRoute))
  push('/bpm/manager/form')
}

/** 初始化 */
onMounted(async () => {
  // 场景一：新增表单
  if (!needId) {
    return
  }
  // 场景二：修改表单
  const id = parseId(query.id)
  if (!id) {
    message.warning('参数错误，表单不能为空！')
    close()
    return
  }
  const data = await getForm(id)
  formData.value = data
  setConfAndFields(designer, data.conf, data.fields)

  if (route.query.type !== 'copy') {
    return
  }
  // 场景三： 复制表单
  const { id: foo, ...copied } = data
  formData.value = copied
  formData.value.name += '_copy'
})
</script>

<template>
  <ContentWrap :body-style="{ padding: '0px' }" class="!mb-0">
    <!-- 表单设计器 -->
    <div
      class="h-[calc(100vh-var(--top-tool-height)-var(--tags-view-height)-var(--app-content-padding)-var(--app-content-padding)-2px)]"
    >
      <fc-designer class="my-designer" ref="designer" :config="designerConfig">
        <template #handle>
          <el-button size="small" type="success" plain @click="handleSave">
            <Icon class="mr-5px" icon="ep:plus" />
            保存
          </el-button>
        </template>
      </fc-designer>
    </div>
  </ContentWrap>

  <!-- 表单保存的弹窗 -->
  <Dialog v-model="dialogVisible" title="保存表单" width="600">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="80px">
      <el-form-item label="表单名" prop="name">
        <el-input v-model="formData.name" placeholder="请输入表单名" />
      </el-form-item>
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
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" placeholder="请输入备注" type="textarea" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<style>
.my-designer {
  ._fc-l,
  ._fc-m,
  ._fc-r {
    border-top: none;
  }
}
</style>
