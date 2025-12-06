<template>
  <div class="probe-page">
    <!-- 搜索表单 -->
    <SearchForm @search="handleSearch" @reset="handleReset" />

    <!-- 操作按钮 -->
    <div class="toolbar">
      <el-button type="primary" @click="handleCreate">新增任务</el-button>
      <el-button type="danger" @click="handleBatchDelete" :disabled="selectedTaskIds.length === 0"
        >批量删除</el-button
      >
    </div>

    <!-- 任务列表 -->
    <TaskList
      :tasks="tasks"
      :total="total"
      :current-page="currentPage"
      :page-size="pageSize"
      @edit="handleEdit"
      @delete="handleDelete"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
      @selection-change="handleSelectionChange"
      @change-status="handleChangeStatus"
    />

    <!-- 任务表单弹窗 -->
    <TaskFormPage
      v-model:visible="formVisible"
      :is-edit-mode="isEditMode"
      :task="currentTask"
      @submit="handleSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import SearchForm from './components/SearchForm.vue'
import TaskList from './components/TaskList.vue'
import TaskFormPage from './components/TaskForm.vue'
import { type ProbeTask, type TaskForm, type QueryTaskListParams, TaskStatus } from '@/types/tasks'
import {
  getProbeTaskList,
  createProbeTask,
  updateProbeTask,
  deleteProbeTask,
  deleteTaskList,
} from '@/api/tasks'

// 分页参数
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 数据列表
const tasks = ref<ProbeTask[]>([])

// 表单相关
const formVisible = ref(false)
const isEditMode = ref(false)
const currentTask = ref<TaskForm | undefined>(undefined)

// 多选相关
const selectedTaskIds = ref<string[]>([])

// 搜索参数 - 使用 QueryTaskListParams 类型
const searchParams = reactive<QueryTaskListParams>({
  ids: '',
  name: undefined,
  status: undefined,
  probe_type: undefined,
  target: undefined,
  page: 1,
  page_size: 10,
  sort_field: 'id',
  sort_order: 'desc',
})

// 获取任务列表 - 添加加载状态控制以减少抖动
const loading = ref(false)

const fetchTasks = () => {
  if (loading.value) return // 防止重复请求

  loading.value = true
  getProbeTaskList(searchParams)
    .then((response) => {
      const { data } = response
      // 修复数据结构不匹配的问题：API返回的是list而不是items
      const newTasks = data.list || data.items || []

      // 使用更平滑的方式更新数据
      if (JSON.stringify(tasks.value) !== JSON.stringify(newTasks)) {
        tasks.value = newTasks
      }

      total.value = data.total || 0
    })
    .catch((error) => {
      ElMessage.error('获取任务列表失败')
      console.error(error)
    })
    .finally(() => {
      loading.value = false
    })
}

// 处理搜索
const handleSearch = (
  params: Omit<QueryTaskListParams, 'page' | 'page_size' | 'ids' | 'sort_field' | 'sort_order'>,
) => {
  // 正确映射搜索参数到 QueryTaskListParams
  Object.assign(searchParams, {
    ids: '',
    name: params.name || undefined,
    status: params.status !== undefined ? params.status : undefined,
    probe_type: params.probe_type !== undefined ? params.probe_type : undefined,
    target: params.target || undefined,
    page: 1,
    page_size: pageSize.value,
    sort_field: 'id',
    sort_order: 'desc',
  })

  currentPage.value = 1
  fetchTasks()
}

// 处理重置
const handleReset = () => {
  Object.assign(searchParams, {
    ids: '',
    name: undefined,
    status: undefined,
    probe_type: undefined,
    target: undefined,
    page: 1,
    page_size: 10,
    sort_field: 'id',
    sort_order: 'desc',
  })
  currentPage.value = 1
  fetchTasks()
}

// 处理创建
const handleCreate = () => {
  isEditMode.value = false
  currentTask.value = undefined
  formVisible.value = true
}

// 处理编辑
const handleEdit = (task: ProbeTask) => {
  isEditMode.value = true
  currentTask.value = { ...task }
  formVisible.value = true
}

// 处理提交 - 优化更新方式
const handleSubmit = (data: TaskForm) => {
  if (isEditMode.value && currentTask.value) {
    // 编辑模式
    // 检查currentTask.value.id是否存在
    if (currentTask.value.id) {
      updateProbeTask(currentTask.value.id.toString(), data)
        .then(() => {
          ElMessage.success('更新成功')
          formVisible.value = false

          // 查找并更新特定任务，而不是刷新整个列表
          const index = tasks.value.findIndex((task) => task.id === currentTask.value!.id)
          if (index !== -1 && tasks.value[index]) {
            // 确保新对象包含所有必需的字段，特别是保留id字段
            // 只更新该任务的数据
            tasks.value[index] = {
              id: currentTask.value!.id!,
              name: data.name,
              type: data.type,
              probe_config: data.probe_config,
              cron_expression: data.cron_expression ?? '',
              start_time: data.start_time ?? 0,
              end_time: data.end_time ?? 0,
              status: data.status ?? TaskStatus.SCHEDULED,
              description: data.description ?? '',
              created_at: tasks.value[index]?.created_at ?? new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }
          } else {
            // 如果没找到，再刷新整个列表
            fetchTasks()
          }
        })
        .catch(() => {
          ElMessage.error('更新失败')
        })
    } else {
      ElMessage.error('任务ID不存在')
    }
  } else {
    // 创建模式
    createProbeTask({ items: [data] })
      .then((response) => {
        ElMessage.success('创建成功')
        formVisible.value = false

        // 如果API返回了创建的任务数据，直接添加到列表中
        if (response.data && response.data.items && response.data.items.length > 0) {
          tasks.value.unshift(response.data.items[0])
          total.value += 1
        } else {
          // 否则刷新整个列表
          fetchTasks()
        }
      })
      .catch(() => {
        ElMessage.error('创建失败')
      })
  }
}

// 处理删除
const handleDelete = async (taskId: string) => {
  // 首先找到对应的任务对象，以便显示确认对话框
  const task = tasks.value.find((t) => t.id === taskId)
  if (!task) {
    ElMessage.error('未找到要删除的任务')
    return
  }

  ElMessageBox.confirm(`确定要删除探测任务 "${task.name}" 吗？`, '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        await deleteProbeTask(taskId)
        ElMessage.success('删除成功')

        // 直接从列表中移除该项，而不是刷新整个列表
        tasks.value = tasks.value.filter((t) => t.id !== taskId)
        total.value--

        // 如果当前页没有数据且不是第一页，则回到上一页
        if (tasks.value.length === 0 && currentPage.value > 1) {
          currentPage.value--
          fetchTasks()
        }
      } catch (error) {
        ElMessage.error('删除失败')
        console.error(error)
      }
    })
    .catch(() => {
      // 取消删除
    })
}

// 处理批量删除
const handleBatchDelete = () => {
  if (selectedTaskIds.value.length === 0) {
    ElMessage.warning('请至少选择一个任务')
    return
  }

  ElMessageBox.confirm(
    `确定要删除选中的 ${selectedTaskIds.value.length} 个任务吗？`,
    '批量删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    },
  )
    .then(async () => {
      try {
        // 使用新的批量删除接口
        await deleteTaskList(selectedTaskIds.value)

        ElMessage.success('批量删除成功')

        // 直接从列表中移除选中的项，而不是刷新整个列表
        const selectedIdsSet = new Set(selectedTaskIds.value)
        tasks.value = tasks.value.filter((task) => !selectedIdsSet.has(task.id))
        total.value -= selectedTaskIds.value.length
        selectedTaskIds.value = [] // 清空选中项

        // 如果当前页没有数据且不是第一页，则回到上一页
        if (tasks.value.length === 0 && currentPage.value > 1) {
          currentPage.value--
          fetchTasks()
        }
      } catch (error) {
        ElMessage.error('批量删除失败')
        console.error(error)
      }
    })
    .catch(() => {
      // 取消删除
    })
}

// 处理分页大小变更
const handleSizeChange = (size: number) => {
  pageSize.value = size
  searchParams.page_size = size
  fetchTasks()
}

// 处理当前页变更
const handleCurrentChange = (page: number) => {
  currentPage.value = page
  searchParams.page = page
  fetchTasks()
}

// 处理多选变化
const handleSelectionChange = (taskIds: string[]) => {
  selectedTaskIds.value = taskIds
}

// 处理任务状态变更
const handleChangeStatus = (task: ProbeTask) => {
  // 查找并更新特定任务的状态，而不是刷新整个列表
  const index = tasks.value.findIndex((t) => t.id === task.id)
  if (index !== -1 && tasks.value[index]) {
    tasks.value[index].status = task.status
  }
}

// 初始化加载
onMounted(() => {
  fetchTasks()
})
</script>

<style scoped>
.probe-page {
  padding: 20px;
}

.toolbar {
  margin-left: 20px;
}
</style>
