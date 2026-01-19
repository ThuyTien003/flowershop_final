import AdminLog from '../models/admin/adminLog.model.js';

export async function logAdminAction(req, action, table_name, record_id = null, details = null) {
  try {
    const admin_id = req.user?.user_id || req.user?.id || null;

    await AdminLog.create({
      admin_id,
      action,
      table_name,
      record_id,
      details,
    });
  } catch (err) {
    console.error(' Lỗi ghi admin log:', err.message);
  }
}
