<template>
  <el-dialog v-model="visible" title="任务详情" width="600px" :before-close="handleClose">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="任务ID">{{ task?.id }}</el-descriptions-item>
      <el-descriptions-item label="任务名称">{{ task?.name }}</el-descriptions-item>
      <el-descriptions-item label="任务类型">
        <el-tag v-if="task?.type === 0">立即执行</el-tag>
        <el-tag v-else-if="task?.type === 1" type="success">定时任务</el-tag>
        <el-tag v-else-if="task?.type === 2" type="warning">循环任务</el-tag>
        <el-tag v-else-if="task?.type === 3" type="danger">周期定时</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="任务状态">
        <el-tag v-if="task?.status === 0">已调度</el-tag>
        <el-tag v-else-if="task?.status === 1" type="warning">已暂停</el-tag>
        <el-tag v-else-if="task?.status === 2" type="danger">已停止</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="探测类型">
        <el-tag v-if="task?.probe_config?.type === 0">HTTP</el-tag>
        <el-tag v-else-if="task?.probe_config?.type === 1" type="success">TCP</el-tag>
        <el-tag v-else-if="task?.probe_config?.type === 2" type="warning">DNS</el-tag>
        <el-tag v-else-if="task?.probe_config?.type === 3" type="danger">PING</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="探测目标">{{ task?.probe_config?.target }}</el-descriptions-item>
      <el-descriptions-item label="Cron表达式">{{ task?.cron_expression }}</el-descriptions-item>

      <!-- 启用TLS项，仅在HTTP类型时显示 -->
      <el-descriptions-item label="启用TLS" v-if="task?.probe_config?.type === 0">
        {{ task?.probe_config?.tls ? '是' : '否' }}
      </el-descriptions-item>

      <el-descriptions-item label="探测端口">{{ task?.probe_config?.port }}</el-descriptions-item>
      <el-descriptions-item label="超时时间"
        >{{ task?.probe_config?.timeout }}ms</el-descriptions-item
      >
      <el-descriptions-item label="失败检测窗口(分钟)">{{
        task?.probe_config?.failure_window_duration
      }}</el-descriptions-item>
      <el-descriptions-item label="成功持续窗口(分钟)">{{
        task?.probe_config?.success_window_duration
      }}</el-descriptions-item>
      <el-descriptions-item label="失败阈值(次数)">{{
        task?.probe_config?.failure_threshold
      }}</el-descriptions-item>
      <el-descriptions-item label="告警对象">
        <el-tag
          v-for="recipient in task?.probe_config?.alert_email_recipients"
          :key="recipient"
          style="margin-right: 5px"
        >
          {{ recipient }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">{{
        task && task.created_at ? formatDateTimeToSecond(task.created_at) : ''
      }}</el-descriptions-item>
      <el-descriptions-item label="更新时间">{{
        task && task.updated_at ? formatDateTimeToSecond(task.updated_at) : ''
      }}</el-descriptions-item>
    </el-descriptions>

    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleClose">关闭</el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import type { ProbeTask } from '@/types/tasks'
import { formatDateTimeToSecond } from '@/utils/datetime'

interface Props {
  modelValue: boolean
  task?: ProbeTask
}

interface Emits {
  (e: 'update:modelValue', value: boolean): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const visible = ref(false)

watch(
  () => props.modelValue,
  (newVal) => {
    visible.value = newVal
  },
  { immediate: true },
)

const handleClose = () => {
  visible.value = false
  emit('update:modelValue', false)
}
</script>

<style scoped>
.dialog-footer {
  display: flex;
  justify-content: flex-end;
}
</style>
