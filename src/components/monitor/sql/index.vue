<template>
  <div class="sql-page">
    <div class="sql-card">
      <el-icon class="sql-icon"><DataAnalysis /></el-icon>
      <h3 class="sql-title">Druid SQL 监控</h3>
      <p class="sql-desc">跳转至 Druid 内置监控页,可查看 SQL 执行次数、耗时排行与慢 SQL 明细。</p>
      <el-button type="primary" @click="goToDruid">
        <el-icon class="icon"><Monitor /></el-icon>
        查看SQL监控
      </el-button>
    </div>
  </div>
</template>

<script setup>
const goToDruid = () => {
  window.location.href = `${import.meta.env.VITE_API_BASE_URL}/druid/`
}
</script>

<style scoped>
.sql-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  padding: 8px;
}

.sql-card {
  max-width: 460px;
  padding: 36px 40px;
  text-align: center;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--bg-card);
  box-shadow: var(--shadow-sm);
}

.sql-icon {
  font-size: 46px;
  color: var(--brand);
}

.sql-title {
  margin: 14px 0 8px;
  font-size: calc(var(--font-size-base, 14px) + 3px);
  font-weight: 700;
  color: var(--text-1);
}

.sql-desc {
  margin: 0 0 22px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-3);
}

.icon {
  margin-right: 4px;
}
</style>
