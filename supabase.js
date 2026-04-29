// ===== Supabase Client for DesignFlow =====
const SUPABASE_URL  = 'https://bhplulfsluvabsdhcazk.supabase.co';
const SUPABASE_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJocGx1bGZzbHV2YWJzZGhjYXprIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzczNTcwMjksImV4cCI6MjA5MjkzMzAyOX0.7LCEg_bKF1eGcCPsh1rCcV6uoiLWb_gqwVL5Uaxh5zw';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
console.log('[Supabase] Client initialized, URL:', SUPABASE_URL);

// ===== Field mapping =====
function toRow(d) {
  return {
    id: d.id, title: d.title, description: d.desc || '',
    requester: d.requester, type: d.type, priority: d.priority,
    status: d.status, start_time: d.start, end_time: d.end,
    created_at: d.created || new Date().toISOString(),
    images: d.images || []
  };
}
function fromRow(r) {
  return {
    id: r.id, title: r.title, desc: r.description,
    requester: r.requester, type: r.type, priority: r.priority,
    status: r.status, start: r.start_time, end: r.end_time,
    created: r.created_at, images: r.images || []
  };
}

// ===== CRUD =====
async function dbLoadAll() {
  const { data, error } = await sb.from('demands').select('*').order('created_at', { ascending: false });
  if (error) { console.error('[Supabase] loadAll error:', error); return null; }
  console.log('[Supabase] loadAll OK, count:', data.length);
  return data.map(fromRow);
}

async function dbInsert(demand) {
  const row = toRow(demand);
  console.log('[Supabase] insert:', row.id);
  const { error } = await sb.from('demands').insert(row);
  if (error) console.error('[Supabase] insert error:', error);
  return !error;
}

async function dbUpdate(id, changes) {
  const row = {};
  if ('title'     in changes) row.title       = changes.title;
  if ('desc'      in changes) row.description  = changes.desc;
  if ('requester' in changes) row.requester    = changes.requester;
  if ('type'      in changes) row.type         = changes.type;
  if ('priority'  in changes) row.priority     = changes.priority;
  if ('status'    in changes) row.status       = changes.status;
  if ('start'     in changes) row.start_time   = changes.start;
  if ('end'       in changes) row.end_time     = changes.end;
  if ('images'    in changes) row.images       = changes.images;
  console.log('[Supabase] update:', id, row);
  const { error } = await sb.from('demands').update(row).eq('id', id);
  if (error) console.error('[Supabase] update error:', error);
  return !error;
}

async function dbDelete(id) {
  console.log('[Supabase] delete:', id);
  const { error } = await sb.from('demands').delete().eq('id', id);
  if (error) console.error('[Supabase] delete error:', error);
  return !error;
}

async function dbBulkInsert(arr) {
  const { error } = await sb.from('demands').insert(arr.map(toRow));
  if (error) console.error('[Supabase] bulkInsert error:', error);
  return !error;
}
