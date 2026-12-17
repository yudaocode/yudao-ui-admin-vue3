<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="860px">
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
          yudao.ai1.custom-tool.groovy-enabled。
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

<script setup lang="ts">
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import { HookApi, Hook } from '@/api/ai1/hook'
import { AiScriptTypeEnum, AI_HOOK_SCRIPT_TYPES } from '@/views/ai1/utils/constants'

/** AI 自定义 Hook 表单：上方是基本信息，下方是 Groovy 脚本代码 */
defineOptions({ name: 'AiHookForm' })

const SCRIPT_MAX_LENGTH = 20000 // 脚本代码的最大长度，与后端一致
const SCRIPT_EXAMPLE = `import cn.iocoder.yudao.module.ai1.hook.AiAgentHook;
import cn.iocoder.yudao.module.ai1.hook.AiHookContext;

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

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const createFormData = (): Hook => ({
  id: undefined,
  name: '',
  type: AiScriptTypeEnum.GROOVY,
  description: undefined,
  scriptCode: '',
  status: CommonStatusEnum.ENABLE
})
const formData = ref<Hook>(createFormData())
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
const formRef = ref() // 表单 Ref
const scriptTypeOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE).filter((dict) =>
    AI_HOOK_SCRIPT_TYPES.includes(dict.value)
  )
) // Hook 支持的脚本类型

/** 填入示例：已有内容时先确认 */
const fillExample = async () => {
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
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await HookApi.getHook(id)
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value }
    if (formType.value === 'create') {
      await HookApi.createHook(data)
      message.success(t('common.createSuccess'))
    } else {
      await HookApi.updateHook(data)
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
const resetForm = () => {
  formData.value = createFormData()
  formRef.value?.resetFields()
}
</script>
