import app from '../hono/hono';
import result from '../model/result';
import BizError from '../error/biz-error';
import userContext from '../security/user-context';
import { isAdmin } from '../security/admin-identity';
import sharedMailboxService from '../service/shared-mailbox-service';

function administrator(c) {
  if (!isAdmin(c.get('user'))) throw new BizError('Administrator access required.', 403);
}

app.get('/shared-mailbox', async c => {
  administrator(c);
  c.header('Cache-Control', 'no-store');
  return c.json(result.ok(await sharedMailboxService.listForAdmin(c)));
});

app.post('/shared-mailbox/grant', async c => {
  administrator(c);
  return c.json(result.ok(await sharedMailboxService.grant(c, await c.req.json(), userContext.getUserId(c))));
});

app.delete('/shared-mailbox/member', async c => {
  administrator(c);
  const accountId = Number(c.req.query('accountId'));
  const userId = Number(c.req.query('userId'));
  if (!Number.isSafeInteger(accountId) || !Number.isSafeInteger(userId)) throw new BizError('Invalid shared mailbox member.', 400);
  return c.json(result.ok(await sharedMailboxService.revoke(c, accountId, userId, userContext.getUserId(c))));
});
