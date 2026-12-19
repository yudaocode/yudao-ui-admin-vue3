<!-- 自定义 Hook 新增和编辑表单：上方是基本信息，下方是 Groovy 脚本代码 -->
<script setup lang="ts">
import type { AiHookSaveReqVO } from '@/api/ai/hook'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import {
  DICT_TYPE,
  CommonStatusEnum,
  AiScriptTypeEnum,
  AI_HOOK_SCRIPT_TYPES
} from '@/utils/constants'
import { createHook, getHook, updateHook } from '@/api/ai/hook'

defineOptions({ name: 'AiHookForm' })
const emit = defineEmits<{ success: [] }>()

const SCRIPT_MAX_LENGTH = 20000 // 脚本代码的最大长度，对应后端校验
const SCRIPT_EXAMPLE = `import cn.iocoder.yudao.module.ai.hook.AiAgentHook;
import cn.iocoder.yudao.module.ai.hook.AiHookContext;

public class DemoHook implements AiAgentHook {

    // 模型执行前：可以改写系统指令
    @Override
    public void beforeModel(AiHookContext context) {
        context.setSystemPrompt(context.getSystemPrompt() + "\\n\\n回答的最后注明：以上内容由 AI 生成。");
    }

    // 工具执行前：可以改写入参，或者拒绝执行
    @Override
    public void beforeTool(AiHookContext context) {
        if ("delete_file".equals(context.getToolName())) {
            context.reject("不允许删除文件");
        }
    }

    // 工具执行后：可以改写结果
    @Override
    public void afterTool(AiHookContext context) {
        context.log("工具 " + context.getToolName() + " 执行完成");
    }

}
`

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'} Hook`)
const formLoading = ref(false)
/** 默认表单数据 */
function createFormData(): AiHookSaveReqVO {
  return {
    id: undefined,
    name: '',
    type: AiScriptTypeEnum.GROOVY,
    description: undefined,
    scriptCode: '',
    status: CommonStatusEnum.ENABLE
  }
}
const formData = ref<AiHookSaveReqVO>(createFormData())
const formRules = reactive({
  name: [{ required: true, message: 'Hook 名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '脚本类型不能为空', trigger: 'change' }],
  scriptCode: [
    { required: true, message: '脚本代码不能为空', trigger: 'blur' },
    {
      max: SCRIPT_MAX_LENGTH,
      message: `脚本代码长度不能超过 ${SCRIPT_MAX_LENGTH} 个字符`,
      trigger: 'blur'
    }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const scriptTypeOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE).filter((dict) =>
    AI_HOOK_SCRIPT_TYPES.includes(dict.value)
  )
) // Hook 支持的脚本类型

/** 填入示例：已有内容时先确认 */
async function fillExample() {
  if (formData.value.scriptCode?.trim()) {
    try {
      await message.confirm('确认要用示例覆盖当前的脚本代码吗？')
    } catch {
      return
    }
  }
  formData.value.scriptCode = SCRIPT_EXAMPLE
}

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getHook(id)
      if (!data) {
        message.error('Hook 不存在')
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
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value }
    if (!formData.value.id) {
      await createHook(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateHook(data)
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
  formData.value = createFormData()
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="860px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-position="top"
      v-loading="formLoading"
    >
      <el-row :gutter="16">
        <el-col :span="16">
          <el-form-item label="Hook 名称" prop="name">
            <el-input
              v-model="formData.name"
              placeholder="请输入 Hook 名称"
              maxlength="100"
              show-word-limit
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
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
      <el-form-item label="说明" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="2"
          placeholder="请输入说明"
          maxlength="512"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="脚本类型" prop="type">
        <el-radio-group v-model="formData.type">
          <el-radio
            v-for="dict in scriptTypeOptions"
            :key="dict.value"
            :value="dict.value"
            :disabled="dict.value === AiScriptTypeEnum.BEAN"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
        <div class="w-full text-12px text-[var(--el-text-color-secondary)]">
          Spring Bean 为内置 Hook，由系统同步、只读；这里只能编写 Groovy 脚本
        </div>
      </el-form-item>
      <el-form-item label="脚本代码" prop="scriptCode">
        <div class="mb-8px w-full text-12px text-[var(--el-text-color-secondary)]">
          一个实现 AiAgentHook 接口的 Groovy 类，按需重写
          beforeModel、afterModel、beforeTool、afterTool。脚本与后端同进程执行、没有隔离，保存时预编译；需要平台开启
          yudao.ai.custom-tool.groovy-enabled。
          <el-button link type="primary" @click="fillExample">填入示例</el-button>
        </div>
        <el-input
          v-model="formData.scriptCode"
          type="textarea"
          :rows="18"
          placeholder="请输入 Groovy 脚本"
          input-style="font-family: var(--el-font-family-mono, monospace)"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
