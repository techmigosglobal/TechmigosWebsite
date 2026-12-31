import http from '@/axios/index.js';

export function sharedMailboxList() {
  return http.get('/shared-mailbox', { noMsg: true });
}

export function sharedMailboxGrant(payload) {
  return http.post('/shared-mailbox/grant', payload);
}

export function sharedMailboxRevoke(accountId, userId) {
  return http.delete('/shared-mailbox/member', { params: { accountId, userId } });
}
