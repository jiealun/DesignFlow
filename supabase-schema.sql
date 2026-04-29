-- DesignFlow Supabase Schema
-- Run this in Supabase SQL Editor to create the table and seed data

-- 1. Create demands table
CREATE TABLE IF NOT EXISTS demands (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  requester   TEXT NOT NULL,
  type        TEXT NOT NULL,
  priority    TEXT NOT NULL CHECK (priority IN ('紧急','高','中','低')),
  status      TEXT NOT NULL DEFAULT '待确认'
              CHECK (status IN ('待确认','已确认','设计中','待审核','已完成','已拒绝')),
  start_time  TEXT NOT NULL,
  end_time    TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  images      JSONB DEFAULT '[]'::jsonb,
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- 2. Indexes
CREATE INDEX IF NOT EXISTS idx_demands_status ON demands (status);
CREATE INDEX IF NOT EXISTS idx_demands_requester ON demands (requester);
CREATE INDEX IF NOT EXISTS idx_demands_priority ON demands (priority);

-- 3. Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_demands_updated ON demands;
CREATE TRIGGER trg_demands_updated
  BEFORE UPDATE ON demands
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- 4. Seed data (12 sample demands with dates relative to today)
-- Helper: builds 'YYYY-MM-DDThh:00' strings using CURRENT_DATE offsets
INSERT INTO demands (id, title, description, requester, type, priority, status, start_time, end_time, created_at, images)
VALUES
  (
    'D1001',
    '618大促主视觉海报',
    '需要一张1920x1080的主视觉海报，风格要年轻活力，突出折扣信息',
    '张明', '海报设计', '紧急', '设计中',
    to_char(CURRENT_DATE - 1, 'YYYY-MM-DD') || 'T10:00',
    to_char(CURRENT_DATE + 1, 'YYYY-MM-DD') || 'T16:00',
    to_char(CURRENT_DATE - 2, 'YYYY-MM-DD') || 'T09:00',
    '[]'::jsonb
  ),
  (
    'D1002',
    '新品发布会邀请函',
    '线上发布会邀请函设计，需要电子版和打印版两个尺寸',
    '李婷', '活动物料', '高', '已确认',
    to_char(CURRENT_DATE + 1, 'YYYY-MM-DD') || 'T09:00',
    to_char(CURRENT_DATE + 3, 'YYYY-MM-DD') || 'T14:00',
    to_char(CURRENT_DATE - 3, 'YYYY-MM-DD') || 'T14:00',
    '[]'::jsonb
  ),
  (
    'D1003',
    '微信公众号封面图 x5',
    '本周5篇推文的封面图',
    '王磊', '社交媒体图', '中', '待确认',
    to_char(CURRENT_DATE, 'YYYY-MM-DD') || 'T14:00',
    to_char(CURRENT_DATE + 2, 'YYYY-MM-DD') || 'T18:00',
    to_char(CURRENT_DATE, 'YYYY-MM-DD') || 'T10:00',
    '[]'::jsonb
  ),
  (
    'D1004',
    'Q3品牌升级物料包',
    '包含名片、信纸、信封、工牌等全套品牌物料更新',
    '赵雪', '品牌物料', '高', '设计中',
    to_char(CURRENT_DATE - 2, 'YYYY-MM-DD') || 'T09:00',
    to_char(CURRENT_DATE + 2, 'YYYY-MM-DD') || 'T12:00',
    to_char(CURRENT_DATE - 6, 'YYYY-MM-DD') || 'T11:00',
    '[]'::jsonb
  ),
  (
    'D1005',
    '抖音短视频封面模板',
    '需要3套不同风格的短视频封面模板',
    '陈浩', '视频封面', '低', '待确认',
    to_char(CURRENT_DATE + 2, 'YYYY-MM-DD') || 'T10:00',
    to_char(CURRENT_DATE + 4, 'YYYY-MM-DD') || 'T17:00',
    to_char(CURRENT_DATE, 'YYYY-MM-DD') || 'T09:00',
    '[]'::jsonb
  ),
  (
    'D1006',
    '线下展会展架设计',
    '参加8月行业展会，需要2个易拉宝和1个背景板设计',
    '刘洋', '展架设计', '紧急', '已确认',
    to_char(CURRENT_DATE, 'YYYY-MM-DD') || 'T09:00',
    to_char(CURRENT_DATE + 2, 'YYYY-MM-DD') || 'T11:00',
    to_char(CURRENT_DATE - 4, 'YYYY-MM-DD') || 'T15:00',
    '[]'::jsonb
  ),
  (
    'D1007',
    '月度营销邮件模板',
    '7月份EDM邮件模板设计',
    '周芳', '邮件模板', '中', '待审核',
    to_char(CURRENT_DATE - 3, 'YYYY-MM-DD') || 'T09:00',
    to_char(CURRENT_DATE, 'YYYY-MM-DD') || 'T12:00',
    to_char(CURRENT_DATE - 8, 'YYYY-MM-DD') || 'T10:00',
    '[]'::jsonb
  ),
  (
    'D1008',
    '产品详情页Banner',
    '新品上线需要3张轮播Banner',
    '吴强', 'Banner设计', '高', '已完成',
    to_char(CURRENT_DATE - 5, 'YYYY-MM-DD') || 'T10:00',
    to_char(CURRENT_DATE - 3, 'YYYY-MM-DD') || 'T16:00',
    to_char(CURRENT_DATE - 12, 'YYYY-MM-DD') || 'T09:00',
    '[]'::jsonb
  ),
  (
    'D1009',
    '团建活动海报',
    '公司夏季团建活动宣传海报',
    '张明', '海报设计', '低', '已完成',
    to_char(CURRENT_DATE - 7, 'YYYY-MM-DD') || 'T09:00',
    to_char(CURRENT_DATE - 5, 'YYYY-MM-DD') || 'T18:00',
    to_char(CURRENT_DATE - 14, 'YYYY-MM-DD') || 'T11:00',
    '[]'::jsonb
  ),
  (
    'D1010',
    '客户案例PPT模板',
    '需要一套高端大气的客户案例展示PPT模板',
    '李婷', 'PPT美化', '中', '设计中',
    to_char(CURRENT_DATE, 'YYYY-MM-DD') || 'T13:00',
    to_char(CURRENT_DATE + 3, 'YYYY-MM-DD') || 'T18:00',
    to_char(CURRENT_DATE - 5, 'YYYY-MM-DD') || 'T14:00',
    '[]'::jsonb
  ),
  (
    'D1011',
    '小红书种草图 x8',
    '8张产品种草图，需要精修+排版',
    '王磊', '社交媒体图', '高', '待确认',
    to_char(CURRENT_DATE + 1, 'YYYY-MM-DD') || 'T10:00',
    to_char(CURRENT_DATE + 3, 'YYYY-MM-DD') || 'T17:00',
    to_char(CURRENT_DATE, 'YYYY-MM-DD') || 'T08:00',
    '[]'::jsonb
  ),
  (
    'D1012',
    '年中总结汇报PPT',
    '市场部年中总结PPT美化，约30页',
    '赵雪', 'PPT美化', '紧急', '设计中',
    to_char(CURRENT_DATE, 'YYYY-MM-DD') || 'T09:00',
    to_char(CURRENT_DATE + 1, 'YYYY-MM-DD') || 'T18:00',
    to_char(CURRENT_DATE - 1, 'YYYY-MM-DD') || 'T16:00',
    '[]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;
