<!-- 数据目的新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { IotDataSinkSaveReqVO } from '@/api/iot/rule/data/sink'

import { createDataSink, getDataSink, updateDataSink } from '@/api/iot/rule/data/sink'
import { DICT_TYPE, CommonStatusEnum, IotDataSinkTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import DatabaseConfigForm from './config/database-config-form.vue'
import HttpConfigForm from './config/http-config-form.vue'
import KafkaMQConfigForm from './config/kafka-mq-config-form.vue'
import MqttConfigForm from './config/mqtt-config-form.vue'
import RabbitMQConfigForm from './config/rabbit-mq-config-form.vue'
import RedisStreamConfigForm from './config/redis-stream-config-form.vue'
import RocketMQConfigForm from './config/rocket-mq-config-form.vue'
import TcpConfigForm from './config/tcp-config-form.vue'
import WebSocketConfigForm from './config/websocket-config-form.vue'

defineOptions({ name: 'IoTDataSinkForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}数据流转目的`)
const formLoading = ref(false)
const formData = ref<Partial<IotDataSinkSaveReqVO>>({
  status: CommonStatusEnum.ENABLE,
  type: IotDataSinkTypeEnum.HTTP,
  config: {} as any
})
const formRules = reactive({
  // 通用字段
  name: [{ required: true, message: '目的名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '目的状态不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '目的类型不能为空', trigger: 'change' }],
  // HTTP 配置
  'config.url': [{ required: true, message: '请求地址不能为空', trigger: 'blur' }],
  'config.method': [{ required: true, message: '请求方法不能为空', trigger: 'blur' }],
  // TCP 配置 (host 和 port 与 RabbitMQ/Redis 共用)
  'config.connectTimeoutMs': [{ required: true, message: '连接超时时间不能为空', trigger: 'blur' }],
  'config.readTimeoutMs': [{ required: true, message: '读取超时时间不能为空', trigger: 'blur' }],
  'config.dataFormat': [{ required: true, message: '数据格式不能为空', trigger: 'change' }],
  // WebSocket 配置
  'config.serverUrl': [
    { required: true, message: 'WebSocket 服务器地址不能为空', trigger: 'blur' }
  ],
  'config.sendTimeoutMs': [{ required: true, message: '发送超时时间不能为空', trigger: 'blur' }],
  // MQTT 配置
  'config.username': [{ required: true, message: '用户名不能为空', trigger: 'blur' }],
  'config.password': [{ required: true, message: '密码不能为空', trigger: 'blur' }],
  'config.clientId': [{ required: true, message: '客户端 ID 不能为空', trigger: 'blur' }],
  'config.topic': [{ required: true, message: '主题不能为空', trigger: 'blur' }],
  // Redis 配置
  'config.dataStructure': [{ required: true, message: '数据结构不能为空', trigger: 'change' }],
  // Database 配置
  'config.jdbcUrl': [{ required: true, message: 'JDBC 连接地址不能为空', trigger: 'blur' }],
  'config.tableName': [{ required: true, message: '目标表名不能为空', trigger: 'blur' }],
  // RocketMQ 配置
  'config.nameServer': [{ required: true, message: 'NameServer 地址不能为空', trigger: 'blur' }],
  'config.accessKey': [{ required: true, message: 'AccessKey 不能为空', trigger: 'blur' }],
  'config.secretKey': [{ required: true, message: 'SecretKey 不能为空', trigger: 'blur' }],
  'config.group': [{ required: true, message: '消费组不能为空', trigger: 'blur' }],
  // Kafka 配置
  'config.bootstrapServers': [{ required: true, message: '服务地址不能为空', trigger: 'blur' }],
  'config.ssl': [{ required: true, message: 'SSL 配置不能为空', trigger: 'change' }],
  // RabbitMQ 配置
  'config.host': [{ required: true, message: '主机地址不能为空', trigger: 'blur' }],
  'config.port': [
    { required: true, message: '端口不能为空', trigger: 'blur' },
    { type: 'number', min: 1, max: 65535, message: '端口号范围 1-65535', trigger: 'blur' }
  ],
  'config.virtualHost': [{ required: true, message: '虚拟主机不能为空', trigger: 'blur' }],
  'config.exchange': [{ required: true, message: '交换机不能为空', trigger: 'blur' }],
  'config.routingKey': [{ required: true, message: '路由键不能为空', trigger: 'blur' }],
  'config.queue': [{ required: true, message: '队列不能为空', trigger: 'blur' }],
  // Redis Stream 配置
  'config.database': [
    { required: true, message: '数据库索引不能为空', trigger: 'blur' },
    { type: 'number', min: 0, message: '数据库索引必须是非负整数', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getDataSink(id)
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
    const data = formData.value as IotDataSinkSaveReqVO
    if (!formData.value.id) {
      await createDataSink(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateDataSink(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 处理目的类型切换 */
function handleTypeChange(type: number) {
  formData.value.type = type
  // 切换类型时重置配置
  formData.value.config = {} as any
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    status: CommonStatusEnum.ENABLE,
    type: IotDataSinkTypeEnum.HTTP,
    config: {} as any
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-form-item label="目的名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入目的名称" />
      </el-form-item>
      <el-form-item label="目的描述" prop="description">
        <el-input v-model="formData.description" height="150px" type="textarea" />
      </el-form-item>
      <el-form-item label="目的类型" prop="type">
        <el-select v-model="formData.type" @change="handleTypeChange">
          <el-option
            v-for="item in getIntDictOptions(DICT_TYPE.IOT_DATA_SINK_TYPE_ENUM)"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <HttpConfigForm v-if="IotDataSinkTypeEnum.HTTP === formData.type" v-model="formData.config" />
      <TcpConfigForm v-if="IotDataSinkTypeEnum.TCP === formData.type" v-model="formData.config" />
      <WebSocketConfigForm
        v-if="IotDataSinkTypeEnum.WEBSOCKET === formData.type"
        v-model="formData.config"
      />
      <MqttConfigForm v-if="IotDataSinkTypeEnum.MQTT === formData.type" v-model="formData.config" />
      <DatabaseConfigForm
        v-if="IotDataSinkTypeEnum.DATABASE === formData.type"
        v-model="formData.config"
      />
      <RocketMQConfigForm
        v-if="IotDataSinkTypeEnum.ROCKETMQ === formData.type"
        v-model="formData.config"
      />
      <KafkaMQConfigForm
        v-if="IotDataSinkTypeEnum.KAFKA === formData.type"
        v-model="formData.config"
      />
      <RabbitMQConfigForm
        v-if="IotDataSinkTypeEnum.RABBITMQ === formData.type"
        v-model="formData.config"
      />
      <RedisStreamConfigForm
        v-if="IotDataSinkTypeEnum.REDIS_STREAM === formData.type"
        v-model="formData.config"
      />
      <el-form-item label="目的状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
