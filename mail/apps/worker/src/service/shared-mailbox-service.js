import BizError from '../error/biz-error';

const HISTORY_MODES = new Set(['all', 'from', 'new']);
const PERMISSIONS = new Set(['read', 'read_send']);

function normalizeMode(value) {
  const mode = String(value || 'new').toLowerCase();
  if (!HISTORY_MODES.has(mode)) throw new BizError('Invalid shared mailbox history mode.', 400);
  return mode;
}

function normalizePermission(value) {
  const permission = String(value || 'read').toLowerCase();
  if (!PERMISSIONS.has(permission)) throw new BizError('Invalid shared mailbox permission.', 400);
  return permission;
}

const sharedMailboxService = {
  async resolve(c, accountId, userId) {
    const id = Number(accountId);
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    const account = await c.env.db.prepare(`
      SELECT account_id AS accountId, user_id AS ownerUserId, email, name, sort, all_receive AS allReceive,
             is_default_send AS isDefaultSend, is_del AS isDel
      FROM account WHERE account_id = ? AND is_del = 0
    `).bind(id).first();
    if (!account) return null;
    if (Number(account.ownerUserId) === Number(userId)) {
      return { ...account, access: 'owner', permission: 'read_send', historyMode: 'all', historyStart: null, boundaryEmailId: 0 };
    }
    const membership = await c.env.db.prepare(`
      SELECT membership_id AS membershipId, permission, history_mode AS historyMode,
             history_start AS historyStart, boundary_email_id AS boundaryEmailId,
             granted_at AS grantedAt
      FROM shared_mailbox_member
      WHERE account_id = ? AND user_id = ? AND revoked_at IS NULL
      LIMIT 1
    `).bind(id, userId).first();
    if (!membership) return null;
    return { ...account, ...membership, access: 'member' };
  },

  async require(c, accountId, userId, { send = false } = {}) {
    const access = await this.resolve(c, accountId, userId);
    if (!access) throw new BizError('Email account not found.', 404);
    if (send && access.permission !== 'read_send' && access.access !== 'owner') {
      throw new BizError('You do not have permission to send from this shared mailbox.', 403);
    }
    return access;
  },

  visibility(access, { userId = 'email.user_id', emailId = 'email.email_id', createTime = 'email.create_time' } = {}) {
    const owner = Number(access.ownerUserId);
    if (access.access === 'owner' || access.historyMode === 'all') return { sql: `${userId} = ?`, binds: [owner] };
    if (access.historyMode === 'from') return { sql: `${userId} = ? AND ${createTime} >= ?`, binds: [owner, access.historyStart] };
    return { sql: `${userId} = ? AND ${emailId} > ?`, binds: [owner, Number(access.boundaryEmailId) || 0] };
  },

  async grant(c, body, grantorId) {
    const accountId = Number(body?.accountId);
    const userId = Number(body?.userId);
    if (!Number.isSafeInteger(accountId) || !Number.isSafeInteger(userId) || accountId <= 0 || userId <= 0) {
      throw new BizError('Invalid shared mailbox member.', 400);
    }
    const permission = normalizePermission(body?.permission);
    const historyMode = normalizeMode(body?.historyMode);
    const historyStart = historyMode === 'from' ? String(body?.historyStart || '').trim() : null;
    if (historyMode === 'from' && !/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?)?(?:Z|[+-]\d{2}:?\d{2})?$/.test(historyStart)) {
      throw new BizError('A valid history start date is required.', 400);
    }
    const account = await c.env.db.prepare('SELECT account_id AS accountId, user_id AS ownerUserId FROM account WHERE account_id=? AND is_del=0').bind(accountId).first();
    const member = await c.env.db.prepare('SELECT user_id AS userId FROM user WHERE user_id=? AND is_del=0 AND status=0').bind(userId).first();
    if (!account || !member) throw new BizError('Mailbox or member not found.', 404);
    if (Number(account.ownerUserId) === userId) throw new BizError('The mailbox owner already has access.', 400);
    const boundary = await c.env.db.prepare('SELECT COALESCE(MAX(email_id), 0) AS boundaryEmailId FROM email WHERE account_id=? AND is_del=0').bind(accountId).first();
    await c.env.db.batch([
      c.env.db.prepare(`UPDATE shared_mailbox_member SET revoked_at=CURRENT_TIMESTAMP
        WHERE account_id=? AND user_id=? AND revoked_at IS NULL`).bind(accountId, userId),
      c.env.db.prepare(`INSERT INTO shared_mailbox_member
        (account_id,user_id,permission,history_mode,history_start,boundary_email_id,granted_by)
        VALUES (?,?,?,?,?,?,?)`).bind(accountId, userId, permission, historyMode, historyStart, Number(boundary?.boundaryEmailId) || 0, grantorId),
      c.env.db.prepare(`INSERT INTO shared_mailbox_audit
        (account_id,user_id,action,permission,history_mode,history_start,actor_user_id)
        VALUES (?,?,?,?,?,?,?)`).bind(accountId, userId, 'grant', permission, historyMode, historyStart, grantorId),
    ]);
    return this.resolve(c, accountId, userId);
  },

  async revoke(c, accountId, userId, actorId) {
    const updated = await c.env.db.prepare(`UPDATE shared_mailbox_member SET revoked_at=CURRENT_TIMESTAMP
      WHERE account_id=? AND user_id=? AND revoked_at IS NULL RETURNING membership_id AS membershipId`).bind(accountId, userId).first();
    if (!updated) throw new BizError('Shared mailbox member not found.', 404);
    await c.env.db.prepare(`INSERT INTO shared_mailbox_audit
      (account_id,user_id,action,actor_user_id) VALUES (?,?,?,?)`).bind(accountId, userId, 'revoke', actorId).run();
    return { membershipId: updated.membershipId };
  },

  async listForAdmin(c) {
    return (await c.env.db.prepare(`
      SELECT m.membership_id AS membershipId, m.account_id AS accountId, a.email AS mailbox,
             m.user_id AS userId, u.email AS memberEmail, m.permission, m.history_mode AS historyMode,
             m.history_start AS historyStart, m.boundary_email_id AS boundaryEmailId,
             m.granted_at AS grantedAt, m.granted_by AS grantedBy
      FROM shared_mailbox_member m
      JOIN account a ON a.account_id=m.account_id
      JOIN user u ON u.user_id=m.user_id
      WHERE m.revoked_at IS NULL AND a.is_del=0 AND u.is_del=0
      ORDER BY a.email, u.email
    `).all()).results || [];
  },
};

export { HISTORY_MODES, PERMISSIONS };
export default sharedMailboxService;
