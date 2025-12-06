<template>
  <el-dialog
    :model-value="visible"
    :title="isEditMode ? '编辑任务' : '创建任务'"
    width="700px"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="120px">
      <el-form-item label="任务名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入任务名称" />
      </el-form-item>

      <!-- 移除了任务类型选择 -->

      <el-form-item label="探测类型" prop="probe_config.type">
        <el-select
          v-model="formData.probe_config.type"
          placeholder="请选择探测类型"
          style="width: 100%"
        >
          <el-option label="HTTP" :value="0" />
          <el-option label="TCP" :value="1" />
          <el-option label="DNS" :value="2" />
          <el-option label="PING" :value="3" />
        </el-select>
      </el-form-item>

      <el-form-item label="目标地址" prop="probe_config.target">
        <el-input v-model="formData.probe_config.target" placeholder="请输入目标地址" />
      </el-form-item>

      <!-- TLS开关，仅在HTTP模式下显示 -->
      <el-form-item label="启用TLS" prop="probe_config.tls" v-if="isHttpMode">
        <el-switch v-model="formData.probe_config.tls" />
      </el-form-item>

      <!-- TCP端口配置，仅在TCP模式下显示 -->
      <el-form-item label="端口" prop="probe_config.port" v-if="isTcpMode">
        <el-input-number
          v-model="formData.probe_config.port"
          :min="1"
          :max="65535"
          controls-position="right"
          style="width: 100%"
          placeholder="请输入端口号"
        />
      </el-form-item>

      <el-form-item label="Cron表达式" prop="cron_expression">
        <el-input v-model="formData.cron_expression" placeholder="请输入Cron表达式" />
      </el-form-item>

      <el-form-item label="超时(毫秒)" prop="probe_config.timeout">
        <el-input-number
          v-model="formData.probe_config.timeout"
          :min="1"
          :max="300000"
          controls-position="right"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="失败窗口(分钟)" prop="probe_config.failure_window_duration">
        <el-input-number
          v-model="formData.probe_config.failure_window_duration"
          :min="1"
          :max="1440"
          controls-position="right"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="成功窗口(分钟)" prop="probe_config.success_window_duration">
        <el-input-number
          v-model="formData.probe_config.success_window_duration"
          :min="1"
          :max="1440"
          controls-position="right"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="失败(次数)" prop="probe_config.failure_threshold">
        <el-input-number
          v-model="formData.probe_config.failure_threshold"
          :min="1"
          :max="100"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="通知对象" prop="probe_config.alert_email_recipients">
        <el-input
          v-model="notificationRecipients"
          placeholder="请输入通知对象邮箱，多个用逗号分隔"
          @blur="handleNotificationBlur"
        />
        <div class="notification-hint">多个邮箱请用逗号(,)分隔</div>
      </el-form-item>
    </el-form>

    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed, onMounted, onUnmounted } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { type TaskForm, ProbeType, TaskType, TaskStatus } from '@/types/tasks'

interface Props {
  visible: boolean
  isEditMode: boolean
  task?: TaskForm
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void
  (e: 'submit', data: TaskForm): void
}>()

const CACHE_KEY = 'task_form_data_cache'

const formRef = ref<FormInstance>()

// 用于临时存储逗号分隔的通知对象字符串
const notificationRecipients = ref('')

const formData = reactive<TaskForm>({
  name: '',
  type: TaskType.RECURRING, // 默认设置为循环任务
  cron_expression: '* * * * *', // 添加cron_expression字段
  probe_config: {
    type: 0,
    target: '',
    tls: false,
    port: 80,
    timeout: 5000,
    failure_window_duration: 2,
    success_window_duration: 2,
    failure_threshold: 1,
    alert_email_recipients: [],
  },
  start_time: undefined,
  end_time: undefined,
  status: TaskStatus.SCHEDULED, // 默认设置为已调度
})

const formRules = reactive<FormRules>({
  name: [{ required: true, message: '请输入任务名称', trigger: 'blur' }],
  cron_expression: [{ required: true, message: '请输入Cron表达式', trigger: 'blur' }], // 设置为必填
  'probe_config.timeout': [{ required: true, message: '请输入超时时间', trigger: 'blur' }],
  'probe_config.type': [{ required: true, message: '请选择探测类型', trigger: 'change' }],
  'probe_config.target': [{ required: true, message: '请输入目标地址', trigger: 'blur' }],
  'probe_config.port': [{ required: true, message: '请输入端口号', trigger: 'blur' }],
  'probe_config.failure_window_duration': [
    { required: true, message: '请输入失败窗口时长', trigger: 'blur' },
  ],
  'probe_config.success_window_duration': [
    { required: true, message: '请输入成功窗口时长', trigger: 'blur' },
  ],
  'probe_config.failure_threshold': [
    { required: true, message: '请输入失败阈值', trigger: 'blur' },
  ],
  'probe_config.alert_email_recipients': [
    {
      required: true,
      validator: (_rule, _value, callback) => {
        // 验证邮箱格式
        if (formData.probe_config.alert_email_recipients.length === 0) {
          callback(new Error('请输入通知对象'))
        } else {
          // 验证每个邮箱格式
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
          const invalidEmails = formData.probe_config.alert_email_recipients.filter(
            (email) => !emailRegex.test(email),
          )

          if (invalidEmails.length > 0) {
            callback(new Error(`以下邮箱格式不正确: ${invalidEmails.join(', ')}`))
          } else {
            callback()
          }
        }
      },
      trigger: 'blur',
    },
  ],
})

// 判断是否为TCP模式
const isTcpMode = computed(() => {
  return formData.probe_config.type === ProbeType.TCP
})

// 判断是否为HTTP模式
const isHttpMode = computed(() => {
  return formData.probe_config.type === ProbeType.HTTP
})

// 解析逗号分隔的通知对象字符串为数组
const parseNotificationRecipients = () => {
  if (notificationRecipients.value) {
    // 按逗号分割并去除每个邮箱两端的空白字符
    const recipients = notificationRecipients.value
      .split(',')
      .map((email) => email.trim())
      .filter((email) => email.length > 0)
    // 更新到formData中
    formData.probe_config.alert_email_recipients = recipients
  } else {
    formData.probe_config.alert_email_recipients = []
  }
}

// 处理通知对象输入框失去焦点事件
const handleNotificationBlur = () => {
  // 解析通知对象
  parseNotificationRecipients()

  // 手动触发验证
  if (formRef.value) {
    formRef.value.validateField('probe_config.alert_email_recipients')
  }
}

// 保存表单数据到本地存储
const saveFormDataToCache = () => {
  try {
    // 只缓存需要的字段
    const cacheData = {
      cron_expression: formData.cron_expression, // 添加cron_expression到缓存
      probe_config: {
        type: formData.probe_config.type,
        target: formData.probe_config.target,
        tls: formData.probe_config.tls,
        port: formData.probe_config.port,
        timeout: formData.probe_config.timeout,
        failure_window_duration: formData.probe_config.failure_window_duration,
        success_window_duration: formData.probe_config.success_window_duration,
        failure_threshold: formData.probe_config.failure_threshold,
      },
      notificationRecipients: notificationRecipients.value,
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData))
  } catch (e) {
    console.warn('Failed to save form data to cache:', e)
  }
}

// 从本地存储加载表单数据
const loadFormDataFromCache = () => {
  try {
    const cachedData = localStorage.getItem(CACHE_KEY)
    if (cachedData) {
      const parsedData = JSON.parse(cachedData)
      // 恢复缓存的数据
      formData.cron_expression = parsedData.cron_expression || '' // 从缓存加载cron_expression
      Object.assign(formData.probe_config, parsedData.probe_config)
      notificationRecipients.value = parsedData.notificationRecipients || ''

      // 解析通知对象
      parseNotificationRecipients()
    }
  } catch (e) {
    console.warn('Failed to load form data from cache:', e)
  }
}

// 监听表单数据变化并保存到缓存
let cacheTimer: number | null = null
const debouncedSaveToCache = () => {
  if (cacheTimer) {
    clearTimeout(cacheTimer)
  }
  cacheTimer = window.setTimeout(saveFormDataToCache, 1000) // 1秒防抖
}

// 监听任务数据变化
watch(
  () => props.task,
  (newTask) => {
    if (newTask && props.isEditMode) {
      Object.assign(formData, newTask)
      // 设置任务类型为循环任务，状态为已调度
      formData.type = TaskType.RECURRING
      formData.status = TaskStatus.SCHEDULED
      // 如果是编辑模式，将现有的通知对象数组转换为逗号分隔的字符串
      if (newTask.probe_config?.alert_email_recipients) {
        notificationRecipients.value = newTask.probe_config.alert_email_recipients.join(', ')
      }
    } else {
      // 重置表单
      Object.assign(formData, {
        name: '',
        type: TaskType.RECURRING, // 默认设置为循环任务
        cron_expression: '* * * * *', // 重置时清空cron_expression
        probe_config: {
          type: 0,
          target: '',
          tls: false,
          port: 80,
          timeout: 5000,
          failure_window_duration: 2,
          success_window_duration: 2,
          failure_threshold: 1,
          alert_email_recipients: [],
        },
        start_time: undefined,
        end_time: undefined,
        status: TaskStatus.SCHEDULED, // 默认设置为已调度
      })
      notificationRecipients.value = ''

      // 加载缓存的数据
      loadFormDataFromCache()
    }
  },
  { immediate: true },
)

// 监听表单数据变化
watch(
  () => [
    formData.cron_expression, // 监听cron_expression变化
    formData.probe_config.type,
    formData.probe_config.target,
    formData.probe_config.tls,
    formData.probe_config.port,
    formData.probe_config.timeout,
    formData.probe_config.failure_window_duration,
    formData.probe_config.success_window_duration,
    formData.probe_config.failure_threshold,
    notificationRecipients.value,
  ],
  () => {
    if (!props.isEditMode) {
      debouncedSaveToCache()
    }
  },
)

// 组件挂载时加载缓存数据
onMounted(() => {
  if (!props.isEditMode) {
    loadFormDataFromCache()
  }
})

// 组件卸载前清除定时器
onUnmounted(() => {
  if (cacheTimer) {
    clearTimeout(cacheTimer)
  }
})

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate((valid: boolean) => {
    if (valid) {
      // 在提交前解析通知对象
      parseNotificationRecipients()

      // 确保任务类型始终为循环任务，状态为已调度
      formData.type = TaskType.RECURRING
      formData.status = TaskStatus.SCHEDULED

      // 提交成功后清除缓存
      localStorage.removeItem(CACHE_KEY)

      emit('submit', formData)
    }
  })
}

const handleClose = () => {
  emit('update:visible', false)
}
</script>

<style scoped>
.notification-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
}
</style>
