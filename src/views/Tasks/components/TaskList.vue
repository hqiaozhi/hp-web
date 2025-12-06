<template>
  <div class="task-list">
    <el-table :data="localTasks" stripe @selection-change="handleSelectionChange" row-key="id">
      <!-- 表格列定义保持不变 -->
      <el-table-column type="selection" width="55"></el-table-column>
      <el-table-column prop="name" label="任务名称" min-width="80" align="left"> </el-table-column>
      <el-table-column prop="type" label="任务类型" width="100" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.type === 0">立即执行</el-tag>
          <el-tag v-else-if="row.type === 1" type="success">定时任务</el-tag>
          <el-tag v-else-if="row.type === 2" type="warning">循环任务</el-tag>
          <el-tag v-else-if="row.type === 3" type="danger">周期定时</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="probe_config.type" label="探测类型" width="100" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.probe_config?.type === 0">HTTP</el-tag>
          <el-tag v-else-if="row.probe_config?.type === 1" type="success">TCP</el-tag>
          <el-tag v-else-if="row.probe_config?.type === 2" type="warning">DNS</el-tag>
          <el-tag v-else-if="row.probe_config?.type === 3" type="danger">PING</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="probe_config.target" label="探测目标" min-width="100" align="left">
      </el-table-column>
      <el-table-column prop="status" label="状态" width="100" align="center">
        <template #default="{ row }">
          <transition name="fade" mode="out-in">
            <el-tag v-if="row.status === 0" :key="`status-${row.id}-0`">已调度</el-tag>
            <el-tag v-else-if="row.status === 1" :key="`status-${row.id}-1`" type="warning"
              >已停止</el-tag
            >
          </transition>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="创建时间" width="180" align="center">
        <template #default="{ row }">
          {{ formatDateTimeToSecond(row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="300" align="center">
        <template #default="{ row }">
          <el-button size="small" @click="showDetail(row)">详情</el-button>
          <el-button size="small" @click="editTask(row)">编辑</el-button>
          <el-button
            size="small"
            :type="getStatusButtonType(row.status)"
            @click="toggleTaskStatus(row)"
          >
            {{ getToggleStatusText(row.status) }}
          </el-button>
          <el-button size="small" type="danger" @click="deleteTask(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页和其他组件保持不变 -->
    <!-- 分页组件 -->
    <div class="pagination-container">
      <el-pagination
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        :current-page="localCurrentPage"
        :page-sizes="[10, 20, 50, 100]"
        :page-size="pageSize"
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        background
      >
      </el-pagination>
    </div>

    <!-- 任务详情弹窗 -->
    <TaskDetail v-model="detailVisible" :task="selectedTask" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { ProbeTask } from '@/types/tasks'
import { controlTask } from '@/api/tasks'
import TaskDetail from './TaskDetail.vue'
import { formatDateTimeToSecond } from '@/utils/datetime'

interface Props {
  tasks: ProbeTask[]
  total: number
  currentPage: number
  pageSize: number
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'edit', task: ProbeTask): void
  (e: 'delete', taskId: string): void
  (e: 'change-status', task: ProbeTask): void
  (e: 'size-change', size: number): void
  (e: 'current-change', page: number): void
  (e: 'selection-change', taskIds: string[]): void
}>()

// 创建本地响应式数据来避免直接修改prop
const localCurrentPage = ref(props.currentPage)
const localTasks = ref<ProbeTask[]>([...props.tasks])

// 详情弹窗相关
const detailVisible = ref(false)
const selectedTask = ref<ProbeTask | undefined>(undefined)

// 多选相关
const selectedTasks = ref<ProbeTask[]>([])

// 监听tasks prop的变化
watch(
  () => props.tasks,
  (newTasks) => {
    localTasks.value = [...newTasks]
  },
)

// 处理多选变化
const handleSelectionChange: (selection: ProbeTask[]) => void = (selection) => {
  selectedTasks.value = selection
  // 向父组件传递选中的任务ID数组
  emit(
    'selection-change',
    selection.map((task) => task.id),
  )
}

// 当页码改变时，更新本地数据并发出事件
const handleCurrentChange = (page: number) => {
  localCurrentPage.value = page
  emit('current-change', page)
}

// 当页面大小改变时，发出事件
const handleSizeChange = (size: number) => {
  emit('size-change', size)
}

// 显示详情
const showDetail = (task: ProbeTask) => {
  selectedTask.value = task
  detailVisible.value = true
}

const editTask = (task: ProbeTask) => {
  emit('edit', task)
}

const deleteTask = (task: ProbeTask) => {
  // 只emit删除事件，传递taskId，让父组件处理实际的删除逻辑
  emit('delete', task.id)
}

// 根据任务状态获取按钮类型
const getStatusButtonType = (status: number) => {
  // 已调度状态(0)显示危险按钮(红色)，表示可以停止
  if (status === 0) {
    return 'danger'
  }
  // 已停止状态(1)显示主要按钮(蓝色)，表示可以启动
  else if (status === 1) {
    return 'primary'
  }
  // 其他状态默认无特殊样式
  return ''
}

// 切换任务状态（启动/停止）
const toggleTaskStatus = async (task: ProbeTask) => {
  try {
    let statusParam = ''
    if (task.status === 0) {
      // 已调度 -> 停止
      statusParam = 'stop'
    } else if (task.status === 1) {
      // 已停止 -> 调度
      statusParam = 'sched'
    } else {
      ElMessage.warning('无法执行此操作')
      return
    }

    // 使用新的controlTask接口，传递任务ID和状态参数
    await controlTask(task.id, statusParam)

    // 实时更新本地任务状态，无需刷新页面
    const taskIndex = localTasks.value.findIndex((t) => t.id === task.id)
    if (taskIndex !== -1 && localTasks.value[taskIndex]) {
      // 直接修改状态属性，保持其他属性不变（使用Vue的响应式更新）
      localTasks.value[taskIndex].status = statusParam === 'stop' ? 1 : 0

      // 如果这个任务在选中列表中，也需要更新
      const selectedIndex = selectedTasks.value.findIndex((t) => t.id === task.id)
      if (selectedIndex !== -1 && selectedTasks.value[selectedIndex]) {
        selectedTasks.value[selectedIndex].status = statusParam === 'stop' ? 1 : 0
      }
    }

    if (statusParam === 'stop') {
      ElMessage.success('任务已停止')
    } else {
      ElMessage.success('任务已调度')
    }
  } catch (error) {
    console.error('操作失败:', error)
  }
}

// 获取切换状态按钮的文本
const getToggleStatusText = (status: number) => {
  switch (status) {
    case 0: // SCHEDULED - 已调度时显示停止
      return '停止'
    case 1: // STOPPED - 已停止时显示启动
      return '启动'
    default:
      return '未知'
  }
}
</script>

<style scoped>
.task-list {
  padding: 20px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
  width: 100%;
}

/* 添加淡入淡出过渡效果 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
