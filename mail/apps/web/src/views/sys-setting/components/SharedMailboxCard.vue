<template>
  <section class="setting-card arc-card shared-mailbox-card" aria-labelledby="shared-mailbox-title">
    <div class="card-header">
      <div>
        <h3 id="shared-mailbox-title" class="card-title">Shared mailbox access</h3>
        <p class="card-desc">Give a teammate access to a mailbox without sharing a password. History is selected per grant.</p>
      </div>
      <el-button text :loading="loading" @click="load">Refresh</el-button>
    </div>
    <div class="card-body">
      <div class="shared-grid">
        <label class="field-item">Mailbox
          <el-select v-model="form.accountId" class="input-standard" :disabled="loading">
            <el-option v-for="item in accounts" :key="item.accountId" :label="item.email" :value="item.accountId" />
          </el-select>
        </label>
        <label class="field-item">Teammate
          <el-select v-model="form.userId" class="input-standard" :disabled="loading">
            <el-option v-for="item in users" :key="item.userId" :label="item.email" :value="item.userId" />
          </el-select>
        </label>
        <label class="field-item">Permission
          <el-select v-model="form.permission" class="input-standard">
            <el-option label="Read only" value="read" />
            <el-option label="Read and send" value="read_send" />
          </el-select>
        </label>
        <label class="field-item">History
          <el-select v-model="form.historyMode" class="input-standard">
            <el-option label="New messages only" value="new" />
            <el-option label="All existing and new messages" value="all" />
            <el-option label="From a selected date" value="from" />
          </el-select>
        </label>
        <label v-if="form.historyMode === 'from'" class="field-item">Start date
          <el-date-picker v-model="form.historyStart" type="date" value-format="YYYY-MM-DD" class="input-standard" />
        </label>
      </div>
      <p class="field-hint">New messages only is the default. Existing messages remain hidden until you choose a wider range.</p>
      <p v-if="error" class="feedback" role="alert">{{ error }}</p>
      <div class="save-row">
        <el-button type="primary" :loading="saving" :disabled="!form.accountId || !form.userId" @click="grant">Grant access</el-button>
      </div>
      <el-table v-if="members.length" :data="members" size="small" class="shared-table">
        <el-table-column prop="mailbox" label="Mailbox" />
        <el-table-column prop="memberEmail" label="Member" />
        <el-table-column label="Access">
          <template #default="{ row }">{{ row.permission === 'read_send' ? 'Read and send' : 'Read only' }}</template>
        </el-table-column>
        <el-table-column label="History">
          <template #default="{ row }">{{ historyLabel(row) }}</template>
        </el-table-column>
        <el-table-column label="Actions" width="110">
          <template #default="{ row }"><el-button link type="danger" @click="revoke(row)">Revoke</el-button></template>
        </el-table-column>
      </el-table>
      <p v-else class="empty-state">No shared mailbox grants yet.</p>
    </div>
  </section>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { accountList, userList } from '@/request/index.js'
import { sharedMailboxList, sharedMailboxGrant, sharedMailboxRevoke } from '@/request/shared-mailbox.js'

const loading = ref(false), saving = ref(false), error = ref('')
const accounts = ref([]), users = ref([]), members = ref([])
const form = reactive({ accountId: null, userId: null, permission: 'read', historyMode: 'new', historyStart: '' })

async function load() {
  loading.value = true; error.value = ''
  try {
    const [accountData, userData, memberData] = await Promise.all([accountList(0, 100), userList({ num: 1, size: 100, status: 0 }), sharedMailboxList()])
    accounts.value = (accountData || []).filter(item => !item.isShared)
    users.value = userData?.list || []
    members.value = memberData || []
    if (!form.accountId) form.accountId = accounts.value[0]?.accountId || null
    if (!form.userId) form.userId = users.value.find(item => !item.isAdmin)?.userId || users.value[0]?.userId || null
  } catch (cause) { error.value = cause?.message || 'Shared mailbox settings could not be loaded.' }
  finally { loading.value = false }
}
async function grant() {
  saving.value = true; error.value = ''
  try {
    await sharedMailboxGrant({ ...form, historyStart: form.historyMode === 'from' ? form.historyStart : null })
    ElMessage.success('Shared mailbox access granted.')
    await load()
  } catch (cause) { error.value = cause?.message || 'Access could not be granted.' }
  finally { saving.value = false }
}
async function revoke(row) {
  try { await ElMessageBox.confirm('Revoke ' + row.memberEmail + ' access to ' + row.mailbox + '?', 'Revoke access', { type: 'warning' }) }
  catch { return }
  try { await sharedMailboxRevoke(row.accountId, row.userId); ElMessage.success('Access revoked.'); await load() }
  catch (cause) { error.value = cause?.message || 'Access could not be revoked.' }
}
function historyLabel(row) {
  if (row.historyMode === 'all') return 'All mail'
  if (row.historyMode === 'from') return 'From ' + row.historyStart
  return 'New messages'
}
onMounted(load)
</script>

<style scoped>
.shared-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.shared-table { margin-top: 18px; width: 100%; }
.empty-state { color: var(--muted); font-size: 13px; padding: 16px 0; }
@media (max-width: 720px) { .shared-grid { grid-template-columns: 1fr; } }
</style>
