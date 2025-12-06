<template>
  <div class="notify-page">
    <!-- 搜索和筛选区域 -->
    <div class="filter-container">
      <el-form :model="queryForm" :inline="true" @submit.prevent="handleSearch">
        <el-form-item label="搜索">
          <el-input
            v-model="queryForm.task_name"
            placeholder="请输入任务名称"
            clearable
            @keyup.enter="handleSearch"
            style="width: 200px"
          />
        </el-form-item>
        <el-form-item label="探测类型">
          <el-select
            v-model="queryForm.probe_type"
            placeholder="请选择"
            clearable
            style="width: 100px"
          >
            <el-option label="全部" value="" />
            <el-option label="HTTP" :value="0" />
            <el-option label="TCP" :value="1" />
            <el-option label="DNS" :value="2" />
            <el-option label="ICMP" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="告警类型">
          <el-select
            v-model="queryForm.alert_type"
            placeholder="请选择"
            clearable
            style="width: 100px"
          >
            <el-option label="全部" value="" />
            <el-option label="失败" :value="0" />
            <el-option label="恢复" :value="1" />
          </el-select>
        </el-form-item>
        <el-form-item label="发送状态">
          <el-select
            v-model="queryForm.send_status"
            placeholder="请选择"
            clearable
            style="width: 100px"
          >
            <el-option label="全部" value="" />
            <el-option label="成功" :value="0" />
            <el-option label="失败" :value="1" />
          </el-select>
        </el-form-item>
        <!-- 添加已读状态筛选 -->
        <el-form-item label="已读状态">
          <el-select
            v-model="queryForm.is_read"
            placeholder="请选择"
            clearable
            style="width: 100px"
          >
            <el-option label="全部" value="" />
            <el-option label="已读" value="true" />
            <el-option label="未读" value="false" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
          <!-- 添加批量删除按钮 -->
          <el-button type="danger" @click="handleBatchDelete" :disabled="selectedRows.length === 0">
            批量删除
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 通知列表 -->
    <div class="table-container">
      <el-table
        :data="tableData"
        style="width: 100%"
        v-loading="loading"
        @selection-change="handleSelectionChange"
        row-key="id"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column
          prop="task_name"
          label="任务名称"
          min-width="120"
          align="left"
          show-overflow-tooltip
        />
        <el-table-column prop="probe_type" label="探测类型" width="100" align="center">
          <template #default="scope">
            <transition name="fade" mode="out-in">
              <el-tag v-if="scope.row.probe_type === 0" :key="`probe-${scope.row.id}-0`"
                >HTTP</el-tag
              >
              <el-tag
                v-else-if="scope.row.probe_type === 1"
                :key="`probe-${scope.row.id}-1`"
                type="success"
                >TCP</el-tag
              >
              <el-tag
                v-else-if="scope.row.probe_type === 2"
                :key="`probe-${scope.row.id}-2`"
                type="warning"
                >ICMP</el-tag
              >
              <el-tag
                v-else-if="scope.row.probe_type === 3"
                :key="`probe-${scope.row.id}-3`"
                type="danger"
                >DNS</el-tag
              >
              <span v-else :key="`probe-${scope.row.id}-other`">{{ scope.row.probe_type }}</span>
            </transition>
          </template>
        </el-table-column>
        <el-table-column prop="alert_type" label="告警类型" width="120" align="center">
          <template #default="scope">
            <transition name="fade" mode="out-in">
              <el-tag
                v-if="scope.row.alert_type === 0"
                :key="`alert-${scope.row.id}-0`"
                type="danger"
                >失败</el-tag
              >
              <el-tag
                v-else-if="scope.row.alert_type === 1"
                :key="`alert-${scope.row.id}-1`"
                type="success"
                >恢复</el-tag
              >
              <span v-else :key="`alert-${scope.row.id}-other`">{{ scope.row.alert_type }}</span>
            </transition>
          </template>
        </el-table-column>
        <el-table-column
          prop="target"
          label="探测目标"
          min-width="150"
          align="left"
          show-overflow-tooltip
        />
        <el-table-column prop="is_read" label="是否已读" width="100" align="center">
          <template #default="scope">
            <transition name="fade" mode="out-in">
              <el-tag v-if="scope.row.is_read" :key="`read-${scope.row.id}-true`" type="success"
                >已读</el-tag
              >
              <el-tag v-else :key="`read-${scope.row.id}-false`" type="info">未读</el-tag>
            </transition>
          </template>
        </el-table-column>
        <el-table-column prop="send_status" label="发送状态" width="100" align="center">
          <template #default="scope">
            <transition name="fade" mode="out-in">
              <el-tag
                v-if="scope.row.send_status === 0"
                :key="`send-${scope.row.id}-0`"
                type="success"
                >成功</el-tag
              >
              <el-tag
                v-else-if="scope.row.send_status === 1"
                :key="`send-${scope.row.id}-1`"
                type="danger"
                >失败</el-tag
              >
              <span v-else :key="`send-${scope.row.id}-other`">{{ scope.row.send_status }}</span>
            </transition>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" min-width="140" align="center">
          <template #default="scope">
            {{ formatDateTimeToSecond(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" @click="handleView(scope.row)">查看</el-button>
            <el-button size="small" type="danger" @click="handleDelete(scope.row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页组件 -->
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="pagination.currentPage"
        v-model:page-size="pagination.pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 通知详情对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      @close="handleDialogClose"
    >
      <div v-if="currentNotify" class="notify-detail">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="任务ID" label-class-name="nowrap-label">{{
            currentNotify.task_id
          }}</el-descriptions-item>
          <el-descriptions-item label="任务名称" label-class-name="nowrap-label">{{
            currentNotify.task_name
          }}</el-descriptions-item>
          <el-descriptions-item label="探测类型" label-class-name="nowrap-label">
            <transition name="fade" mode="out-in">
              <el-tag
                v-if="currentNotify.probe_type === 0"
                :key="`detail-probe-${currentNotify.id}-0`"
                >HTTP</el-tag
              >
              <el-tag
                v-else-if="currentNotify.probe_type === 1"
                :key="`detail-probe-${currentNotify.id}-1`"
                type="success"
                >TCP</el-tag
              >
              <el-tag
                v-else-if="currentNotify.probe_type === 2"
                :key="`detail-probe-${currentNotify.id}-2`"
                type="warning"
                >ICMP</el-tag
              >
              <span v-else :key="`detail-probe-${currentNotify.id}-other`">{{
                currentNotify.probe_type
              }}</span>
            </transition>
          </el-descriptions-item>
          <el-descriptions-item label="探测目标" label-class-name="nowrap-label">{{
            currentNotify.target
          }}</el-descriptions-item>
          <el-descriptions-item label="告警类型" label-class-name="nowrap-label">
            <transition name="fade" mode="out-in">
              <el-tag
                v-if="currentNotify.alert_type === 0"
                :key="`detail-alert-${currentNotify.id}-0`"
                type="danger"
                >失败</el-tag
              >
              <el-tag
                v-else-if="currentNotify.alert_type === 1"
                :key="`detail-alert-${currentNotify.id}-1`"
                type="success"
                >恢复</el-tag
              >
              <span v-else :key="`detail-alert-${currentNotify.id}-other`">{{
                currentNotify.alert_type
              }}</span>
            </transition>
          </el-descriptions-item>
          <el-descriptions-item label="发送状态" label-class-name="nowrap-label">
            <transition name="fade" mode="out-in">
              <el-tag
                v-if="currentNotify.send_status === 0"
                :key="`detail-send-${currentNotify.id}-0`"
                type="success"
                >成功</el-tag
              >
              <el-tag
                v-else-if="currentNotify.send_status === 1"
                :key="`detail-send-${currentNotify.id}-1`"
                type="danger"
                >失败</el-tag
              >
              <span v-else :key="`detail-send-${currentNotify.id}-other`">{{
                currentNotify.send_status
              }}</span>
            </transition>
          </el-descriptions-item>
          <el-descriptions-item label="是否已读" label-class-name="nowrap-label">
            <transition name="fade" mode="out-in">
              <el-tag
                v-if="currentNotify.is_read"
                :key="`detail-read-${currentNotify.id}-true`"
                type="success"
                >已读</el-tag
              >
              <el-tag v-else :key="`detail-read-${currentNotify.id}-false`" type="info"
                >未读</el-tag
              >
            </transition>
          </el-descriptions-item>
          <el-descriptions-item label="接收人" label-class-name="nowrap-label">
            <div v-for="(recipient, index) in currentNotify.recipients" :key="index">
              {{ recipient }}
            </div>
          </el-descriptions-item>
          <el-descriptions-item label="通知内容" label-class-name="nowrap-label">
            <div>{{ currentNotify.message }}</div>
          </el-descriptions-item>
          <el-descriptions-item label="创建时间" label-class-name="nowrap-label">{{
            formatDateTimeToSecond(currentNotify.created_at)
          }}</el-descriptions-item>
        </el-descriptions>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getNotifyList, deleteNotify, updateReadStatus, deleteNotifyList } from '@/api/notify'
import { type PageParams, type NotifyItem } from '@/types/notify'
import { formatDateTimeToSecond } from '@/utils/datetime'

// 查询表单
const queryForm = reactive({
  task_name: '',
  probe_type: '',
  alert_type: '',
  send_status: '',
  is_read: '', // 用于筛选已读/未读状态
})

// 分页参数
const pagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
})

// 表格数据
const tableData = ref<NotifyItem[]>([])

// 加载状态
const loading = ref(false)

// 对话框相关
const dialogVisible = ref(false)
const dialogTitle = ref('通知详情')
const currentNotify = ref<NotifyItem | null>(null)

// 选中的数据
const selectedRows = ref<NotifyItem[]>([])

// 请求控制器用于取消请求
let fetchController: AbortController | null = null

// 获取通知列表数据 - 添加防抖和更平滑的更新
const fetchNotifyList = async () => {
  // 如果有正在进行的请求，取消它
  if (fetchController) {
    fetchController.abort()
  }

  if (loading.value) return

  loading.value = true
  fetchController = new AbortController()

  try {
    // 构造分页参数和查询参数
    const params: PageParams = {
      page: pagination.currentPage,
      page_size: pagination.pageSize,
      task_name: queryForm.task_name,
      probe_type: queryForm.probe_type !== '' ? parseInt(queryForm.probe_type) : undefined,
      alert_type: queryForm.alert_type !== '' ? parseInt(queryForm.alert_type) : undefined,
      send_status: queryForm.send_status !== '' ? parseInt(queryForm.send_status) : undefined,
      is_read: queryForm.is_read !== '' ? queryForm.is_read === 'true' : undefined,
    }

    // 调用API获取数据
    const response = await getNotifyList(params)
    // 解析响应数据
    if (response.data && response.data.items) {
      // 只有当数据真正发生变化时才更新
      if (JSON.stringify(tableData.value) !== JSON.stringify(response.data.items)) {
        tableData.value = response.data.items
      }
      pagination.total = response.data.total || 0
    } else {
      tableData.value = []
      pagination.total = 0
    }
  } catch (error: unknown) {
    // 忽略取消请求的错误
    if ((error as Error).name !== 'AbortError') {
      console.error('获取通知列表失败:', error)
      ElMessage.error('获取通知列表失败')
      tableData.value = []
      pagination.total = 0
    }
  } finally {
    loading.value = false
    fetchController = null
  }
}

// 处理查看通知详情 - 优化已读状态更新
const handleView = async (row: NotifyItem) => {
  // 先显示通知详情
  currentNotify.value = { ...row } // 创建副本避免直接修改原对象
  dialogTitle.value = '通知详情'
  dialogVisible.value = true

  // 如果已经是已读状态，则无需更新
  if (row.is_read) {
    return
  }

  try {
    // 调用API更新已读状态
    const response = await updateReadStatus(row.id)
    console.log('更新已读状态成功:', response)

    // 更新当前通知为已读
    if (currentNotify.value) {
      currentNotify.value.is_read = true
    }

    // 直接更新表格数据中的对应项，而不刷新整个列表
    const index = tableData.value.findIndex((item) => item.id === row.id)
    if (index !== -1 && tableData.value[index]) {
      // 直接修改属性而不是替换整个对象
      tableData.value[index].is_read = true
    }
  } catch (error) {
    console.error('更新已读状态失败:', error)
    ElMessage.error('更新已读状态失败')
  }
}

// 处理删除通知 - 优化删除后的数据更新
const handleDelete = (row: NotifyItem) => {
  ElMessageBox.confirm(`确定要删除通知"${row.task_name}"吗？`, '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        // 调用API删除通知
        const response = await deleteNotify(row.id)
        console.log('删除通知成功:', response)
        ElMessage.success('删除成功')

        // 直接从列表中移除该项，而不是刷新整个列表
        const index = tableData.value.findIndex((item) => item.id === row.id)
        if (index !== -1) {
          tableData.value.splice(index, 1)
          pagination.total -= 1

          // 如果当前页没有数据且不是第一页，则回到上一页
          if (tableData.value.length === 0 && pagination.currentPage > 1) {
            pagination.currentPage--
            await fetchNotifyList()
          }
        }
      } catch (error) {
        console.error('删除通知失败:', error)
        ElMessage.error('删除通知失败')
      }
    })
    .catch(() => {
      // 用户取消删除
    })
}

// 处理批量删除通知 - 优化删除后的数据更新
const handleBatchDelete = () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请至少选择一个通知')
    return
  }

  ElMessageBox.confirm(`确定要删除选中的 ${selectedRows.value.length} 个通知吗？`, '批量删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        // 获取选中项的ID列表
        const ids = selectedRows.value.map((row) => row.id)

        // 调用新的批量删除API
        await deleteNotifyList(ids)

        ElMessage.success('批量删除成功')

        // 直接从列表中移除选中的项，而不是刷新整个列表
        const selectedIds = new Set(ids)
        tableData.value = tableData.value.filter((item) => !selectedIds.has(item.id))
        pagination.total -= selectedRows.value.length

        selectedRows.value = [] // 清空选中项

        // 如果当前页没有数据且不是第一页，则回到上一页
        if (tableData.value.length === 0 && pagination.currentPage > 1) {
          pagination.currentPage--
          await fetchNotifyList()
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

// 处理查询
const handleSearch = () => {
  pagination.currentPage = 1
  fetchNotifyList()
}

// 处理重置
const handleReset = () => {
  queryForm.task_name = ''
  queryForm.probe_type = ''
  queryForm.alert_type = ''
  queryForm.send_status = ''
  queryForm.is_read = '' // 重置已读状态筛选
  pagination.currentPage = 1
  fetchNotifyList()
}

// 处理分页大小变化
const handleSizeChange = (val: number) => {
  pagination.pageSize = val
  pagination.currentPage = 1
  fetchNotifyList()
}

// 处理当前页变化
const handleCurrentChange = (val: number) => {
  pagination.currentPage = val
  fetchNotifyList()
}

// 处理选择变化
const handleSelectionChange = (val: NotifyItem[]) => {
  selectedRows.value = val
}

// 处理对话框关闭
const handleDialogClose = () => {
  currentNotify.value = null
}

// 组件挂载时获取数据
onMounted(() => {
  fetchNotifyList()
})
</script>

<style scoped lang="scss">
.notify-page {
  padding: 20px;

  .filter-container {
    margin-bottom: 20px;
    padding: 20px;
    background-color: #f5f7fa;
    border-radius: 4px;

    :deep(.el-form-item) {
      margin-bottom: 0;
    }
  }

  .table-container {
    margin-bottom: 20px;
  }

  .pagination-container {
    display: flex;
    justify-content: flex-end;
    padding: 20px 0;
  }

  .notify-detail {
    max-height: 500px;
    overflow-y: auto;

    :deep(.nowrap-label) {
      white-space: nowrap;
    }
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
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
}
</style>
