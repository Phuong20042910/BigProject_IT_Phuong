import { createEvent, getEvent, listEvents, listManagerEvents, listManagerOrganizations, updateManagerEvent } from '../modules/catalog.js';
import { cancelOrder, expireOrders, holdOrder, listOrders, orderFor, payOrderDemo, quoteOrder } from '../modules/orders.js';
import { checkIn, listTickets } from '../modules/tickets.js';
import { createVoucher, listPromotions, listVouchers, publishVoucher } from '../modules/vouchers.js';
import { activateInvitation, inviteAccount } from '../modules/invitations.js';

export function createRoutes(db, auth, { demo, sendInvitation }) {
  const customer = ['CUSTOMER'];
  const manager = ['ORGANIZER_ADMIN'];
  const routes = [
    ['GET', /^\/health$/, [], () => ({ status: 'ok', mode: demo ? 'demo' : 'password', paymentMode: demo ? 'demo' : 'unavailable' })],
    ['GET', /^\/api\/auth\/registration-options$/, [], () => auth.registrationOptions()],
    ['POST', /^\/api\/auth\/register$/, [], ({ body, address }) => auth.register(body, address)],
    ['POST', /^\/api\/auth\/login$/, [], ({ body, address }) => auth.signIn(body, address)],
    ['POST', /^\/api\/auth\/logout$/, null, async ({ hash }) => ({ signedOut: await auth.logout(hash) })],
    ['GET', /^\/api\/me$/, null, ({ user }) => user],
    ['PATCH', /^\/api\/me$/, null, ({ user, body }) => auth.updateProfile(user.id, body)],
    ['GET', /^\/api\/events$/, [], async ({ searchParams }) => { await expireOrders(db); return listEvents(db, { year: searchParams.get('year') ?? undefined }); }],
    ['GET', /^\/api\/events\/([a-z0-9-]+)$/, [], async ({ id }) => { await expireOrders(db); return getEvent(db, id); }],
    ['POST', /^\/api\/admin\/events$/, manager, ({ body, user }) => createEvent(db, body, user.id)],
    ['GET', /^\/api\/admin\/organizations$/, manager, ({ user }) => listManagerOrganizations(db, user.id)],
    ['GET', /^\/api\/admin\/events$/, manager, async ({ user, searchParams }) => {
      await expireOrders(db);
      return listManagerEvents(db, user.id, searchParams.get('organizationId'), searchParams.get('year') ?? undefined);
    }],
    ['PATCH', /^\/api\/admin\/events\/([a-z0-9-]+)$/, manager, ({ id, body, user }) => updateManagerEvent(db, user.id, id, body)],
    ['GET', /^\/api\/promotions$/, [], () => listPromotions(db)],
    ['GET', /^\/api\/admin\/vouchers$/, manager, () => listVouchers(db)],
    ['POST', /^\/api\/admin\/vouchers$/, manager, ({ body }) => createVoucher(db, body)],
    ['PATCH', /^\/api\/admin\/vouchers\/([A-Z0-9-]+)\/publication$/, manager, ({ id, body }) => publishVoucher(db, id, body.published)],
    ['GET', /^\/api\/orders$/, customer, async ({ user }) => { await expireOrders(db); return listOrders(db, user.id); }],
    ['POST', /^\/api\/orders$/, customer, ({ user, body }) => holdOrder(db, user.id, body)],
    ['GET', /^\/api\/orders\/([a-f0-9-]+)$/, customer, async ({ user, id }) => { await expireOrders(db); return orderFor(db, user.id, id); }],
    ['POST', /^\/api\/orders\/([a-f0-9-]+)\/cancel$/, customer, ({ user, id }) => cancelOrder(db, user.id, id)],
    ['POST', /^\/api\/orders\/([a-f0-9-]+)\/voucher\/quote$/, customer, ({ user, id, body }) => quoteOrder(db, user.id, id, body.code)],
    ['GET', /^\/api\/tickets$/, customer, ({ user }) => listTickets(db, user.id)],
    ['POST', /^\/api\/checkin\/scan$/, ['GATEKEEPER', ...manager], ({ body, user }) => checkIn(db, body, demo ? undefined : user)],
  ];
  if (demo) {
    routes.push(['POST', /^\/api\/orders\/([a-f0-9-]+)\/pay-demo$/, customer,
      ({ user, id, body }) => payOrderDemo(db, user.id, id, body.voucherCode)]);
  } else {
    routes.push(
      ['POST', /^\/api\/admin\/invitations$/, manager, ({ user, body }) => inviteAccount(db, user.id, body, sendInvitation)],
      ['POST', /^\/api\/auth\/invitations\/activate$/, [], ({ body }) => activateInvitation(db, body)],
    );
  }

  return routes;
}
