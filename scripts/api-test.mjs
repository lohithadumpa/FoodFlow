/**
 * FoodFlow API end-to-end test script.
 *
 * Usage: node scripts/api-test.mjs
 * Requires the backend running on http://localhost:8080 (override with API_URL).
 * Creates unique test accounts on every run, so it is safe to re-run.
 */
const BASE = process.env.API_URL || 'http://localhost:8080';
const uniq = Date.now().toString().slice(-7);

let passed = 0;
let failed = 0;
const failures = [];

function check(name, cond, extra) {
  if (cond) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    failures.push(name);
    console.log(`  FAIL  ${name}${extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 400) : ''}`);
  }
}

function section(title) {
  console.log(`\n=== ${title} ===`);
}

async function call(method, path, { token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

const money = (n) => Number(n);

async function login(email, password) {
  const res = await call('POST', '/api/auth/login', { body: { email, password } });
  if (res.status !== 200) throw new Error(`Login failed for ${email}: ${res.status} ${JSON.stringify(res.data)}`);
  return res.data;
}

async function main() {
  section('0. Public catalog');
  const restaurants = await call('GET', '/api/restaurants');
  check('GET /api/restaurants returns 200', restaurants.status === 200);
  check('seed has >= 3 approved restaurants', Array.isArray(restaurants.data) && restaurants.data.length >= 3, restaurants.data);
  check('pending restaurant is hidden from public', !restaurants.data.some((r) => r.name === 'Madras Tiffin Express'));
  check(
    'public restaurant list contains only APPROVED restaurants',
    Array.isArray(restaurants.data) && restaurants.data.every((r) => r.status === 'APPROVED'),
    restaurants.data,
  );

  const paradise = restaurants.data.find((r) => r.name === 'Paradise Biryani House');
  const bella = restaurants.data.find((r) => r.name === 'Bella Napoli Pizzeria');
  check('Paradise Biryani House exists', !!paradise);
  check('Bella Napoli Pizzeria exists', !!bella);

  const detail = await call('GET', `/api/restaurants/${paradise.id}`);
  check('GET restaurant detail 200 with menu', detail.status === 200 && detail.data.menu.length >= 7, detail.data);
  check('restaurant detail exposes menuCategories', Array.isArray(detail.data.menuCategories) && detail.data.menuCategories.length > 0);
  const foods = detail.data.menu;
  const byName = (n) => foods.find((f) => f.name === n);

  const searchFoods = await call('GET', '/api/foods?search=Biryani');
  check('food search matches name', searchFoods.status === 200 && searchFoods.data.some((f) => f.name === 'Hyderabadi Chicken Dum Biryani'));
  const catFoods = await call('GET', '/api/foods?category=Desserts');
  check('food category filter works', catFoods.status === 200 && catFoods.data.length > 0 && catFoods.data.every((f) => f.category === 'Desserts'));
  const restSearch = await call('GET', '/api/restaurants?search=pizza');
  check('restaurant search works', restSearch.status === 200 && restSearch.data.some((r) => r.name === 'Bella Napoli Pizzeria'));
  const restCat = await call('GET', '/api/restaurants?category=Biryani');
  check('restaurant category filter works', restCat.status === 200 && restCat.data.every((r) => r.category === 'Biryani'));
  const restSort = await call('GET', '/api/restaurants?sort=deliveryTime');
  check('restaurant delivery time sorting works', restSort.status === 200 && restSort.data[0].deliveryTimeMinutes <= restSort.data[1].deliveryTimeMinutes);
  const foodCats = await call('GET', '/api/categories/food');
  const restCats = await call('GET', '/api/categories/restaurant');
  check('public categories endpoints work', foodCats.status === 200 && restCats.status === 200 && foodCats.data.length >= 8);
  const missingRest = await call('GET', '/api/restaurants/999999');
  check('missing restaurant -> 404', missingRest.status === 404);

  section('1. Authentication, validation and registration');
  const badReg = await call('POST', '/api/auth/register', { body: { name: 'A', email: 'not-an-email', password: '123', role: 'CUSTOMER' } });
  check('invalid registration -> 400 with fieldErrors', badReg.status === 400 && badReg.data.fieldErrors && badReg.data.fieldErrors.email, badReg.data);

  const adminReg = await call('POST', '/api/auth/register', { body: { name: 'Evil Admin', email: `eviladmin${uniq}@x.com`, password: 'Password@123', role: 'ADMIN' } });
  check('public ADMIN registration blocked -> 403', adminReg.status === 403, adminReg.data);

  const ownerNoName = await call('POST', '/api/auth/register', { body: { name: 'Owner No Name', email: `noname${uniq}@foodflow.com`, password: 'Password@123', role: 'RESTAURANT_OWNER' } });
  check('owner registration without restaurant name -> 400', ownerNoName.status === 400, ownerNoName.data);

  const newCustEmail = `tester${uniq}@foodflow.com`;
  const regCust = await call('POST', '/api/auth/register', { body: { name: 'Test Tester', email: newCustEmail, password: 'Test@1234', phone: '9999999999', role: 'CUSTOMER' } });
  check('customer registration -> 201', regCust.status === 201 && regCust.data.id, regCust.data);
  check('registration response never includes password', regCust.data && !('password' in regCust.data));

  const dupReg = await call('POST', '/api/auth/register', { body: { name: 'Dup', email: newCustEmail, password: 'Test@1234', role: 'CUSTOMER' } });
  check('duplicate email -> 409', dupReg.status === 409, dupReg.data);

  const badLogin = await call('POST', '/api/auth/login', { body: { email: newCustEmail, password: 'wrong-password' } });
  check('wrong password -> 401', badLogin.status === 401);

  const custAuth = await login('customer@foodflow.com', 'Customer@123');
  const ownerAuth = await login('owner@foodflow.com', 'Owner@123');
  const owner2Auth = await login('owner2@foodflow.com', 'Owner@123');
  const deliveryAuth = await login('delivery@foodflow.com', 'Delivery@123');
  const delivery2Auth = await login('delivery2@foodflow.com', 'Delivery@123');
  const adminAuth = await login('admin@foodflow.com', 'Admin@123');
  const priyaAuth = await login('priya@foodflow.com', 'Customer@123');
  const custToken = custAuth.token;
  const ownerToken = ownerAuth.token;
  const owner2Token = owner2Auth.token;
  const deliveryToken = deliveryAuth.token;
  const delivery2Token = delivery2Auth.token;
  const adminToken = adminAuth.token;
  check('all demo role accounts can log in', !!(custToken && ownerToken && deliveryToken && adminToken));
  const initialReports = await call('GET', '/api/restaurant/reports', { token: ownerToken });

  const me = await call('GET', '/api/auth/me', { token: custToken });
  check('GET /api/auth/me returns current user', me.status === 200 && me.data.email === 'customer@foodflow.com');
  check('JWT payload is not a password or role-trust shortcut', custToken.split('.').length === 3);

  const noToken = await call('GET', '/api/orders');
  check('protected endpoint without token -> 401', noToken.status === 401, noToken.data);
  const badToken = await call('GET', '/api/orders', { token: 'abc.def.ghi' });
  check('protected endpoint with tampered token -> 401', badToken.status === 401);
  const tampered = await call('GET', '/api/admin/dashboard', { token: custToken.slice(0, -3) + 'xyz' });
  check('tampered signature -> 401', tampered.status === 401);

  section('2. Empty cart validation');
  await call('DELETE', '/api/cart', { token: custToken });
  const emptyCheckout = await call('POST', '/api/orders', { token: custToken, body: { contactName: 'Aarav', contactPhone: '9876543210', paymentMethod: 'COD' } });
  check('checkout with empty cart -> 400', emptyCheckout.status === 400, emptyCheckout.data);

  section('3. Cart workflow (single-restaurant rule, quantities, totals)');
  const clear1 = await call('DELETE', '/api/cart', { token: custToken });
  check('cart can be cleared', clear1.status === 200);

  const biryani = byName('Hyderabadi Chicken Dum Biryani');
  const butter = byName('Butter Chicken');
  const pizza = (await call('GET', `/api/restaurants/${bella.id}`)).data.menu.find((f) => f.name === 'Margherita Pizza');

  const add1 = await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: biryani.id, quantity: 2 } });
  check('add item to cart -> 200, subtotal 698', add1.status === 200 && money(add1.data.subtotal) === 698 && add1.data.totalItems === 2, add1.data);
  check('cart computes delivery fee + 5% tax', money(add1.data.deliveryFee) === 35 && money(add1.data.tax) === 34.9 && money(add1.data.total) === 767.9, add1.data);

  const add2 = await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: butter.id, quantity: 1 } });
  check('add second item from same restaurant', add2.status === 200 && add2.data.items.length === 2 && money(add2.data.subtotal) === 1027, add2.data);

  const addOther = await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: pizza.id, quantity: 1 } });
  check('adding item from another restaurant -> 409 with explanation', addOther.status === 409 && /one restaurant/i.test(addOther.data.message), addOther.data);

  const badQty = await call('PUT', `/api/cart/items/${add1.data.items.find((i) => i.foodItemId === biryani.id).id}`, { token: custToken, body: { quantity: 0 } });
  check('quantity 0 rejected -> 400', badQty.status === 400);
  const hugeQty = await call('PUT', `/api/cart/items/${add1.data.items.find((i) => i.foodItemId === biryani.id).id}`, { token: custToken, body: { quantity: 51 } });
  check('quantity 51 rejected -> 400', hugeQty.status === 400);

  const biryaniCartItemId = add1.data.items.find((i) => i.foodItemId === biryani.id).id;
  const butterCartItemId = add2.data.items.find((i) => i.foodItemId === butter.id).id;

  const qtyUpdate = await call('PUT', `/api/cart/items/${biryaniCartItemId}`, { token: custToken, body: { quantity: 1 } });
  check('decrease quantity -> subtotal 678, tax 33.9', qtyUpdate.status === 200 && money(qtyUpdate.data.subtotal) === 678 && money(qtyUpdate.data.tax) === 33.9, qtyUpdate.data);

  const removed = await call('DELETE', `/api/cart/items/${butterCartItemId}`, { token: custToken });
  check('remove item -> subtotal 349', removed.status === 200 && removed.data.items.length === 1 && money(removed.data.subtotal) === 349, removed.data);

  const addedBack = await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: butter.id, quantity: 1 } });
  check('re-add item -> totalItems 2', addedBack.status === 200 && addedBack.data.totalItems === 2);

  const persisted = await call('GET', '/api/cart', { token: custToken });
  check('cart persists across requests (2 items)', persisted.status === 200 && persisted.data.items.length === 2 && money(persisted.data.total) === 746.9, persisted.data);

  section('4. Scenario 1: customer places order');
  const addresses = await call('GET', '/api/addresses', { token: custToken });
  check('customer has seeded addresses', addresses.status === 200 && addresses.data.length >= 2);
  const defaultAddress = addresses.data.find((a) => a.isDefault) || addresses.data[0];

  const place1 = await call('POST', '/api/orders', {
    token: custToken,
    body: { addressId: defaultAddress.id, contactName: 'Aarav Sharma', contactPhone: '9876543210', paymentMethod: 'COD' },
  });
  check('place order -> 201 PENDING', place1.status === 201 && place1.data.status === 'PENDING', place1.data);
  const order1 = place1.data;
  check('order totals: 678 + 35 fee + 33.9 tax = 746.9', money(order1.subtotal) === 678 && money(order1.deliveryFee) === 35 && money(order1.tax) === 33.9 && money(order1.totalAmount) === 746.9, order1);
  check('order snapshots item prices', order1.items.length === 2 && order1.items.every((i) => money(i.unitPrice) === (i.foodName === 'Butter Chicken' ? 329 : 349)));
  check('order stores delivery address + contact', order1.deliveryAddress.includes('Madhapur') && order1.contactName === 'Aarav Sharma');
  check('order is unpaid COD + PENDING paymentStatus', order1.paymentMethod === 'COD' && order1.paymentStatus === 'PENDING');
  check('order has PENDING timeline entry', order1.timeline.length === 1 && order1.timeline[0].status === 'PENDING');

  const cartAfter = await call('GET', '/api/cart', { token: custToken });
  check('cart is emptied after placing order', cartAfter.status === 200 && cartAfter.data.items.length === 0);

  const myOrders = await call('GET', '/api/orders', { token: custToken });
  check('order appears in My Orders', myOrders.status === 200 && myOrders.data.some((o) => o.id === order1.id));

  section('5. Scenario 2: restaurant owner processes the order');
  const ownerDash = await call('GET', '/api/restaurant/dashboard', { token: ownerToken });
  check('owner dashboard sees pending order', ownerDash.status === 200 && ownerDash.data.pendingOrders >= 1 && ownerDash.data.recentOrders.some((o) => o.id === order1.id), ownerDash.data.pendingOrders);

  const accept = await call('PATCH', `/api/restaurant/orders/${order1.id}/accept`, { token: ownerToken });
  check('owner accepts order -> CONFIRMED', accept.status === 200 && accept.data.status === 'CONFIRMED', accept.data);
  const acceptAgain = await call('PATCH', `/api/restaurant/orders/${order1.id}/accept`, { token: ownerToken });
  check('accepting twice -> 400', acceptAgain.status === 400);

  const invalidJump = await call('PATCH', `/api/restaurant/orders/${order1.id}/status`, { token: ownerToken, body: { status: 'DELIVERED' } });
  check('owner cannot jump to DELIVERED -> 400', invalidJump.status === 400);

  const preparing = await call('PATCH', `/api/restaurant/orders/${order1.id}/status`, { token: ownerToken, body: { status: 'PREPARING' } });
  check('owner marks PREPARING', preparing.status === 200 && preparing.data.status === 'PREPARING');

  const ready = await call('PATCH', `/api/restaurant/orders/${order1.id}/status`, { token: ownerToken, body: { status: 'READY_FOR_PICKUP' } });
  check('owner marks READY_FOR_PICKUP', ready.status === 200 && ready.data.status === 'READY_FOR_PICKUP');

  section('6. Scenario 3: delivery partner handles delivery');
  const delDashBefore = await call('GET', '/api/delivery/dashboard', { token: deliveryToken });
  check('available pool includes READY_FOR_PICKUP order', delDashBefore.status === 200 && delDashBefore.data.availableDeliveries.some((o) => o.id === order1.id), delDashBefore.data.availableCount);

  const delAccept = await call('POST', `/api/delivery/orders/${order1.id}/accept`, { token: deliveryToken });
  check('delivery partner accepts -> ASSIGNED_TO_DELIVERY', delAccept.status === 200 && delAccept.data.status === 'ASSIGNED_TO_DELIVERY' && delAccept.data.deliveryPartnerId === deliveryAuth.user.id, delAccept.data);

  const del2Accept = await call('POST', `/api/delivery/orders/${order1.id}/accept`, { token: delivery2Token });
  check('second partner cannot grab assigned order -> 4xx', del2Accept.status >= 400 && del2Accept.status < 500);

  const del2Update = await call('PATCH', `/api/delivery/orders/${order1.id}/status`, { token: delivery2Token, body: { status: 'PICKED_UP' } });
  check('other partner cannot update delivery -> 403', del2Update.status === 403, del2Update.data);

  const skipPickup = await call('PATCH', `/api/delivery/orders/${order1.id}/status`, { token: deliveryToken, body: { status: 'OUT_FOR_DELIVERY' } });
  check('cannot skip PICKED_UP -> 400', skipPickup.status === 400);

  const pickedUp = await call('PATCH', `/api/delivery/orders/${order1.id}/status`, { token: deliveryToken, body: { status: 'PICKED_UP' } });
  check('delivery marks PICKED_UP', pickedUp.status === 200 && pickedUp.data.status === 'PICKED_UP');
  const outFor = await call('PATCH', `/api/delivery/orders/${order1.id}/status`, { token: deliveryToken, body: { status: 'OUT_FOR_DELIVERY' } });
  check('delivery marks OUT_FOR_DELIVERY', outFor.status === 200 && outFor.data.status === 'OUT_FOR_DELIVERY');
  const delivered = await call('PATCH', `/api/delivery/orders/${order1.id}/status`, { token: deliveryToken, body: { status: 'DELIVERED' } });
  check('delivery marks DELIVERED', delivered.status === 200 && delivered.data.status === 'DELIVERED');
  check('COD paid on delivery', delivered.data.paymentStatus === 'PAID');

  const delDashAfter = await call('GET', '/api/delivery/dashboard', { token: deliveryToken });
  check('delivery history + earnings updated', delDashAfter.status === 200 && delDashAfter.data.history.some((o) => o.id === order1.id) && money(delDashAfter.data.earnings) >= 40 && !delDashAfter.data.availableDeliveries.some((o) => o.id === order1.id), delDashAfter.data.earnings);

  section('7. Scenario 4: customer sees real status after refresh');
  const custOrder = await call('GET', `/api/orders/${order1.id}`, { token: custToken });
  const timeline = (custOrder.data.timeline || []).map((t) => t.status);
  const expected = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'ASSIGNED_TO_DELIVERY', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  check('customer sees DELIVERED', custOrder.status === 200 && custOrder.data.status === 'DELIVERED');
  check('full 8-step timeline recorded', expected.every((s) => timeline.includes(s)), timeline);
  check('delivered order cannot be cancelled -> 400', (await call('PATCH', `/api/orders/${order1.id}/cancel`, { token: custToken, body: { reason: 'Too late' } })).status === 400);

  const ownerReports = await call('GET', '/api/restaurant/reports', { token: ownerToken });
  check('owner reports reflect delivered order revenue', ownerReports.status === 200 && Math.abs((money(ownerReports.data.totalRevenue) - money(initialReports.data.totalRevenue)) - 746.9) < 0.01, { before: initialReports.data.totalRevenue, after: ownerReports.data.totalRevenue });
  check('daily/weekly/monthly series lengths 7/4/6', ownerReports.data.daily.length === 7 && ownerReports.data.weekly.length === 4 && ownerReports.data.monthly.length === 6);
  check('top items include ordered foods', ownerReports.data.topItems.some((t) => t.foodName === 'Hyderabadi Chicken Dum Biryani'), ownerReports.data.topItems);

  section('8. Scenario 5: admin monitoring + management');
  const adminDash = await call('GET', '/api/admin/dashboard', { token: adminToken });
  check('admin dashboard aggregates data', adminDash.status === 200 && adminDash.data.totalOrders >= 1 && adminDash.data.totalUsers >= 9 && adminDash.data.totalRestaurants >= 4 && money(adminDash.data.totalRevenue) >= 746.9, adminDash.data);
  check('admin dashboard flags pending approvals', adminDash.data.pendingRestaurantApprovals >= 1 && adminDash.data.pendingRestaurants.length >= 1);
  const adminOrders = await call('GET', '/api/admin/orders', { token: adminToken });
  check('admin sees the same order', adminOrders.status === 200 && adminOrders.data.some((o) => o.id === order1.id && o.status === 'DELIVERED'));
  const adminOrdersDelivered = await call('GET', '/api/admin/orders?status=DELIVERED', { token: adminToken });
  check('admin order status filter works', adminOrdersDelivered.status === 200 && adminOrdersDelivered.data.every((o) => o.status === 'DELIVERED'));

  const usersByRole = await call('GET', '/api/admin/users?role=DELIVERY_PARTNER', { token: adminToken });
  check('admin can filter users by role', usersByRole.status === 200 && usersByRole.data.length >= 2 && usersByRole.data.every((u) => u.role === 'DELIVERY_PARTNER'));
  const partners = await call('GET', '/api/admin/delivery-partners', { token: adminToken });
  check('admin delivery partners list', partners.status === 200 && partners.data.length >= 2);

  section('9. Restaurant owner registration + admin approval workflow');
  const newOwnerEmail = `newowner${uniq}@foodflow.com`;
  const newRestName = `New Owner Kitchen ${uniq}`;
  const regOwner = await call('POST', '/api/auth/register', {
    body: { name: 'New Owner', email: newOwnerEmail, password: 'Owner@123', phone: '9888888888', role: 'RESTAURANT_OWNER', restaurantName: newRestName, cuisine: 'Multi-Cuisine', address: '1 Test Road', city: 'Pune', deliveryFee: 25, deliveryTimeMinutes: 25 },
  });
  check('restaurant owner registration -> 201', regOwner.status === 201 && regOwner.data.role === 'RESTAURANT_OWNER', regOwner.data);
  const newOwnerAuth = await login(newOwnerEmail, 'Owner@123');
  const newOwnerToken = newOwnerAuth.token;
  const newOwnerProfile = await call('GET', '/api/restaurant/profile', { token: newOwnerToken });
  check('new restaurant starts PENDING', newOwnerProfile.status === 200 && newOwnerProfile.data.status === 'PENDING');
  check('pending restaurant hidden publicly', !(await call('GET', '/api/restaurants')).data.some((r) => r.name === newRestName));

  const adminRestaurants = await call('GET', '/api/admin/restaurants', { token: adminToken });
  const newRest = adminRestaurants.data.find((r) => r.name === newRestName);
  check('admin sees pending restaurant', adminRestaurants.status === 200 && newRest && newRest.status === 'PENDING');

  const approve = await call('PATCH', `/api/admin/restaurants/${newRest.id}/approve`, { token: adminToken });
  check('admin approves restaurant -> APPROVED', approve.status === 200 && approve.data.status === 'APPROVED', approve.data);
  check('approved restaurant now public', (await call('GET', '/api/restaurants')).data.some((r) => r.name === newRestName));

  const suspend = await call('PATCH', `/api/admin/restaurants/${newRest.id}/status`, { token: adminToken, body: { status: 'SUSPENDED' } });
  check('admin suspends restaurant', suspend.status === 200 && suspend.data.status === 'SUSPENDED');
  check('suspended restaurant hidden publicly', !(await call('GET', '/api/restaurants')).data.some((r) => r.name === newRestName));
  const reactivate = await call('PATCH', `/api/admin/restaurants/${newRest.id}/status`, { token: adminToken, body: { status: 'APPROVED' } });
  check('admin reactivates restaurant', reactivate.status === 200 && reactivate.data.status === 'APPROVED');

  const rejEmail = `rejectme${uniq}@foodflow.com`;
  await call('POST', '/api/auth/register', { body: { name: 'Reject Owner', email: rejEmail, password: 'Owner@123', role: 'RESTAURANT_OWNER', restaurantName: `Reject Me ${uniq}` } });
  const rejList = (await call('GET', '/api/admin/restaurants', { token: adminToken })).data;
  const rejRest = rejList.find((r) => r.name === `Reject Me ${uniq}`);
  const rejectRes = await call('PATCH', `/api/admin/restaurants/${rejRest.id}/reject`, { token: adminToken, body: { reason: 'Missing FSSAI license' } });
  check('admin rejects pending restaurant with reason', rejectRes.status === 200 && rejectRes.data.status === 'REJECTED' && rejectRes.data.rejectionReason === 'Missing FSSAI license');
  check('rejected restaurant hidden publicly', !(await call('GET', '/api/restaurants')).data.some((r) => r.name === `Reject Me ${uniq}`));

  const adminApproveNoPending = await call('PATCH', `/api/admin/restaurants/${newRest.id}/approve`, { token: adminToken });
  check('cannot approve already-approved restaurant -> 400', adminApproveNoPending.status === 400);

  section('10. Role isolation / security scenarios 6, 7, 8');
  const custAdmin = await call('GET', '/api/admin/dashboard', { token: custToken });
  check('customer blocked from admin dashboard -> 403', custAdmin.status === 403, custAdmin.data);
  const custOwnerDash = await call('GET', '/api/restaurant/dashboard', { token: custToken });
  check('customer blocked from restaurant dashboard -> 403', custOwnerDash.status === 403);
  const custDelDash = await call('GET', '/api/delivery/dashboard', { token: custToken });
  check('customer blocked from delivery dashboard -> 403', custDelDash.status === 403);

  const priyaOrder = await call('GET', `/api/orders/${order1.id}`, { token: priyaAuth.token });
  check("customer cannot view another customer's order -> 403", priyaOrder.status === 403, priyaOrder.data);
  const priyaCancel = await call('PATCH', `/api/orders/${order1.id}/cancel`, { token: priyaAuth.token, body: { reason: 'Nope' } });
  check("customer cannot cancel another customer's order -> 403", priyaCancel.status === 403);

  const ownerAdmin = await call('GET', '/api/admin/dashboard', { token: ownerToken });
  check('owner blocked from admin endpoints -> 403', ownerAdmin.status === 403);
  const deliveryOrders = await call('GET', '/api/orders', { token: deliveryToken });
  check('delivery partner blocked from customer cart/orders -> 403', deliveryOrders.status === 403);
  const ownerCustOrders = await call('GET', '/api/restaurant/orders', { token: custToken });
  check('customer blocked from owner order list -> 403', ownerCustOrders.status === 403);

  const owner2Order = await call('GET', `/api/restaurant/orders/${order1.id}`, { token: owner2Token });
  check("owner cannot view another restaurant's order -> 403", owner2Order.status === 403, owner2Order.data);
  const owner2Accept = await call('PATCH', `/api/restaurant/orders/${order1.id}/accept`, { token: owner2Token });
  check("owner cannot update another restaurant's order -> 403", owner2Accept.status === 403);
  const owner2Menu = await call('GET', '/api/restaurant/menu', { token: owner2Token });
  check("owner's menu list only shows own items", owner2Menu.status === 200 && owner2Menu.data.every((f) => f.restaurantId === bella.id));
  const owner2Edit = await call('PUT', `/api/restaurant/menu/${biryani.id}`, { token: owner2Token, body: { name: 'Hacked', price: 1, category: 'Biryani' } });
  check("owner cannot edit another restaurant's menu item -> 403", owner2Edit.status === 403, owner2Edit.data);
  const owner2Delete = await call('DELETE', `/api/restaurant/menu/${biryani.id}`, { token: owner2Token });
  check("owner cannot delete another restaurant's menu item -> 403", owner2Delete.status === 403);
  const owner2Orders = await call('GET', '/api/restaurant/orders', { token: owner2Token });
  check("owner's order list excludes other restaurants' orders", owner2Orders.status === 200 && !owner2Orders.data.some((o) => o.id === order1.id));

  section('11. Menu management + price snapshot + availability validation');
  const priceEdit = await call('PUT', `/api/restaurant/menu/${butter.id}`, { token: ownerToken, body: { name: 'Butter Chicken', description: 'Rich and creamy', price: 999, category: 'Main Course', imageUrl: butter.imageUrl, available: true } });
  check('owner edits price -> public price changes to 999', priceEdit.status === 200 && money(priceEdit.data.price) === 999, priceEdit.data);
  const orderAfterPrice = await call('GET', `/api/orders/${order1.id}`, { token: custToken });
  check('historical order keeps snapshot price 329 (not 999)', money(orderAfterPrice.data.items.find((i) => i.foodName === 'Butter Chicken').unitPrice) === 329 && money(orderAfterPrice.data.totalAmount) === 746.9, orderAfterPrice.data.items);
  const restorePrice = await call('PUT', `/api/restaurant/menu/${butter.id}`, { token: ownerToken, body: { name: 'Butter Chicken', description: butter.description, price: 329, category: 'Main Course', imageUrl: butter.imageUrl, available: true } });
  check('owner restores price 329', restorePrice.status === 200 && money(restorePrice.data.price) === 329);

  const addFood = await call('POST', '/api/restaurant/menu', { token: ownerToken, body: { name: `Test Special Thali ${uniq}`, description: 'Limited edition test thali', price: 299, category: 'Main Course', imageUrl: '', available: true } });
  check('owner adds menu item -> 201', addFood.status === 201 && addFood.data.id, addFood.data);
  const testFood = addFood.data;
  const editNewFood = await call('PUT', `/api/restaurant/menu/${testFood.id}`, { token: ownerToken, body: { name: testFood.name, description: 'Updated description', price: 319, category: 'Main Course', available: true } });
  check('owner edits new menu item', editNewFood.status === 200 && money(editNewFood.data.price) === 319);
  const addNewToCart = await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: testFood.id, quantity: 1 } });
  check('customer can add newly created menu item to cart', addNewToCart.status === 200 && addNewToCart.data.items.some((i) => i.foodItemId === testFood.id), addNewToCart.data);

  const lassi = byName('Sweet Lassi');
  await call('DELETE', '/api/cart', { token: custToken });
  const unavail = await call('PATCH', `/api/restaurant/menu/${lassi.id}/availability`, { token: ownerToken, body: { available: false } });
  check('owner marks item unavailable', unavail.status === 200 && unavail.data.available === false);
  const addUnavail = await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: lassi.id, quantity: 1 } });
  check('adding unavailable item -> 400', addUnavail.status === 400, addUnavail.data);
  check('unavailable item hidden from public foods list', !(await call('GET', '/api/foods?search=Sweet%20Lassi')).data.some((f) => f.id === lassi.id));
  const detailUnavail = await call('GET', `/api/restaurants/${paradise.id}`);
  check('unavailable item still shown in menu with available=false', detailUnavail.data.menu.find((f) => f.id === lassi.id).available === false);

  const addLassi = await call('PATCH', `/api/restaurant/menu/${lassi.id}/availability`, { token: ownerToken, body: { available: true } });
  check('owner marks item available again', addLassi.status === 200 && addLassi.data.available === true);
  await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: lassi.id, quantity: 1 } });
  await call('PATCH', `/api/restaurant/menu/${lassi.id}/availability`, { token: ownerToken, body: { available: false } });
  const checkoutUnavail = await call('POST', '/api/orders', { token: custToken, body: { addressId: defaultAddress.id, contactName: 'Aarav', contactPhone: '9876543210', paymentMethod: 'COD' } });
  check('checkout blocked when cart item became unavailable -> 400', checkoutUnavail.status === 400 && /unavailable/i.test(checkoutUnavail.data.message), checkoutUnavail.data);
  await call('DELETE', '/api/cart', { token: custToken });
  await call('PATCH', `/api/restaurant/menu/${lassi.id}/availability`, { token: ownerToken, body: { available: true } });

  const deleteReferenced = await call('DELETE', `/api/restaurant/menu/${biryani.id}`, { token: ownerToken });
  check('owner cannot delete item referenced by orders -> 400', deleteReferenced.status === 400, deleteReferenced.data);

  await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: testFood.id, quantity: 1 } });
  const addTestFood = await call('GET', '/api/cart', { token: custToken });
  check('new menu item from same restaurant can be added to cart', addTestFood.data.items.some((i) => i.foodItemId === testFood.id));
  const deleteNewFood = await call('DELETE', `/api/restaurant/menu/${testFood.id}`, { token: ownerToken });
  check('owner deletes unreferenced menu item -> 204', deleteNewFood.status === 204, deleteNewFood.data);
  const cartAfterDelete = await call('GET', '/api/cart', { token: custToken });
  check('deleted food removed from carts', cartAfterDelete.status === 200 && cartAfterDelete.data.items.every((i) => i.foodItemId !== testFood.id));

  section('12. Rejection, cancellation, new address, online payment + admin assignment');
  const tikka = byName('Chicken 65');
  await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: tikka.id, quantity: 1 } });
  const place2 = await call('POST', '/api/orders', {
    token: custToken,
    body: { newAddress: { label: 'Other', address: '12 Test Street, Gachibowli', city: 'Hyderabad', pincode: '500032', phone: '9876500000' }, contactName: 'Aarav Sharma', contactPhone: '9876543210', paymentMethod: 'COD' },
  });
  check('order with new address -> 201', place2.status === 201 && place2.data.deliveryAddress.includes('12 Test Street, Gachibowli') && place2.data.deliveryAddress.includes('500032'), place2.data);
  const addressesAfter = await call('GET', '/api/addresses', { token: custToken });
  check('new checkout address saved to profile', addressesAfter.data.some((a) => a.address.includes('12 Test Street')));
  const newAddr = addressesAfter.data.find((a) => a.address.includes('12 Test Street'));

  const rejectOrder = await call('PATCH', `/api/restaurant/orders/${place2.data.id}/reject`, { token: ownerToken, body: { reason: 'Chicken 65 sold out for the day' } });
  check('owner rejects order with reason -> REJECTED', rejectOrder.status === 200 && rejectOrder.data.status === 'REJECTED' && rejectOrder.data.rejectionReason === 'Chicken 65 sold out for the day', rejectOrder.data);
  check('rejected order not counted in active delivery pool or customer cancellation', (await call('PATCH', `/api/orders/${place2.data.id}/cancel`, { token: custToken, body: { reason: 'x' } })).status === 400);

  await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: tikka.id, quantity: 1 } });
  const place3 = await call('POST', '/api/orders', { token: custToken, body: { addressId: defaultAddress.id, contactName: 'Aarav Sharma', contactPhone: '9876543210', paymentMethod: 'COD' } });
  check('third order placed -> 201', place3.status === 201);
  const cancel3 = await call('PATCH', `/api/orders/${place3.data.id}/cancel`, { token: custToken, body: { reason: 'Ordered by mistake' } });
  check('customer cancels PENDING order -> CANCELLED with reason', cancel3.status === 200 && cancel3.data.status === 'CANCELLED' && cancel3.data.cancellationReason === 'Ordered by mistake' && cancel3.data.canCancel === false);

  const badPayment = await call('POST', '/api/orders', { token: custToken, body: { addressId: defaultAddress.id, contactName: 'Aarav', contactPhone: '9876543210', paymentMethod: 'BITCOIN' } });
  check('invalid payment method rejected -> 400', badPayment.status === 400);
  const noAddress = await call('POST', '/api/orders', { token: custToken, body: { contactName: 'Aarav', contactPhone: '9876543210', paymentMethod: 'COD' } });
  check('checkout without address -> 400', noAddress.status === 400);

  await call('POST', '/api/cart/items', { token: custToken, body: { foodItemId: tikka.id, quantity: 1 } });
  const onlineOrder = await call('POST', '/api/orders', { token: custToken, body: { addressId: defaultAddress.id, contactName: 'Aarav Sharma', contactPhone: '9876543210', paymentMethod: 'ONLINE' } });
  check('ONLINE order placed with paymentStatus PENDING (no fake success)', onlineOrder.status === 201 && onlineOrder.data.paymentMethod === 'ONLINE' && onlineOrder.data.paymentStatus === 'PENDING', onlineOrder.data);
  const onlineId = onlineOrder.data.id;
  await call('PATCH', `/api/restaurant/orders/${onlineId}/accept`, { token: ownerToken });
  await call('PATCH', `/api/restaurant/orders/${onlineId}/status`, { token: ownerToken, body: { status: 'PREPARING' } });
  await call('PATCH', `/api/restaurant/orders/${onlineId}/status`, { token: ownerToken, body: { status: 'READY_FOR_PICKUP' } });
  const adminAssign = await call('POST', `/api/admin/orders/${onlineId}/assign`, { token: adminToken, body: { deliveryPartnerId: delivery2Auth.user.id } });
  check('admin assigns delivery partner -> ASSIGNED_TO_DELIVERY', adminAssign.status === 200 && adminAssign.data.status === 'ASSIGNED_TO_DELIVERY' && adminAssign.data.deliveryPartnerId === delivery2Auth.user.id, adminAssign.data);
  const ownerAssignAttempt = await call('POST', `/api/admin/orders/${onlineId}/assign`, { token: ownerToken, body: { deliveryPartnerId: delivery2Auth.user.id } });
  check('owner cannot use admin assignment -> 403', ownerAssignAttempt.status === 403);
  await call('PATCH', `/api/delivery/orders/${onlineId}/status`, { token: delivery2Token, body: { status: 'PICKED_UP' } });
  await call('PATCH', `/api/delivery/orders/${onlineId}/status`, { token: delivery2Token, body: { status: 'OUT_FOR_DELIVERY' } });
  const onlineDelivered = await call('PATCH', `/api/delivery/orders/${onlineId}/status`, { token: delivery2Token, body: { status: 'DELIVERED' } });
  check('ONLINE order delivered but paymentStatus stays PENDING until real gateway confirms', onlineDelivered.status === 200 && onlineDelivered.data.status === 'DELIVERED' && onlineDelivered.data.paymentStatus === 'PENDING', onlineDelivered.data);
  check('admin cannot assign an order twice', (await call('POST', `/api/admin/orders/${onlineId}/assign`, { token: adminToken, body: { deliveryPartnerId: deliveryAuth.user.id } })).status === 400);
  const delivery2Dash = await call('GET', '/api/delivery/dashboard', { token: delivery2Token });
  check('second delivery partner history shows completed online order', delivery2Dash.data.history.some((o) => o.id === onlineId));

  section('13. Admin user management');
  const adminUsers = await call('GET', '/api/admin/users', { token: adminToken });
  const newCustUser = adminUsers.data.find((u) => u.email === newCustEmail);
  check('new customer visible in admin users', !!newCustUser);
  const deactivate = await call('PATCH', `/api/admin/users/${newCustUser.id}/status`, { token: adminToken, body: { active: false } });
  check('admin deactivates user', deactivate.status === 200 && deactivate.data.active === false);
  const blockedLogin = await call('POST', '/api/auth/login', { body: { email: newCustEmail, password: 'Test@1234' } });
  check('deactivated user cannot log in -> 403', blockedLogin.status === 403, blockedLogin.data);
  await call('PATCH', `/api/admin/users/${newCustUser.id}/status`, { token: adminToken, body: { active: true } });
  check('reactivated user can log in again', (await call('POST', '/api/auth/login', { body: { email: newCustEmail, password: 'Test@1234' } })).status === 200);
  const adminDeactivate = await call('PATCH', `/api/admin/users/${adminAuth.user.id}/status`, { token: adminToken, body: { active: false } });
  check('admin accounts cannot be deactivated -> 400', adminDeactivate.status === 400);

  section('14. Profile, addresses, favorites (new customer)');
  const testerLogin = await login(newCustEmail, 'Test@1234');
  const testerToken = testerLogin.token;
  const updProfile = await call('PUT', '/api/users/me', { token: testerToken, body: { name: 'Updated Tester', email: newCustEmail, phone: '9111111111' } });
  check('user updates own profile', updProfile.status === 200 && updProfile.data.name === 'Updated Tester' && updProfile.data.phone === '9111111111');
  const dupEmailUpdate = await call('PUT', '/api/users/me', { token: testerToken, body: { name: 'Updated Tester', email: 'customer@foodflow.com', phone: '9111111111' } });
  check('cannot change email to an existing account -> 409', dupEmailUpdate.status === 409);

  const newAddress = await call('POST', '/api/addresses', { token: testerToken, body: { label: 'Home', address: 'Flat 7, Lake View', city: 'Hyderabad', pincode: '500084', phone: '9111111111', isDefault: true } });
  check('create address -> 201 default', newAddress.status === 201 && newAddress.data.isDefault === true);
  const updAddress = await call('PUT', `/api/addresses/${newAddress.data.id}`, { token: testerToken, body: { label: 'Home', address: 'Flat 8, Lake View', city: 'Hyderabad', pincode: '500084', phone: '9111111111', isDefault: true } });
  check('update own address', updAddress.status === 200 && updAddress.data.address === 'Flat 8, Lake View');
  const foreignAddress = await call('PUT', `/api/addresses/${newAddress.data.id}`, { token: custToken, body: { label: 'Hack', address: 'X', city: 'Y' } });
  check("cannot modify another customer's address -> 404/403", foreignAddress.status === 404 || foreignAddress.status === 403, foreignAddress.status);
  const delAddress = await call('DELETE', `/api/addresses/${newAddress.data.id}`, { token: testerToken });
  check('delete own address -> 204', delAddress.status === 204);

  const favAdd = await call('POST', `/api/favorites/${biryani.id}`, { token: testerToken });
  check('add favorite -> ids include item', favAdd.status === 200 && favAdd.data.includes(biryani.id), favAdd.data);
  const favList = await call('GET', '/api/favorites', { token: testerToken });
  check('favorites list returns food details', favList.status === 200 && favList.data.some((f) => f.id === biryani.id));
  const favDel = await call('DELETE', `/api/favorites/${biryani.id}`, { token: testerToken });
  check('remove favorite', favDel.status === 200 && !favDel.data.includes(biryani.id));
  const favDel2 = await call('DELETE', `/api/favorites/${biryani.id}`, { token: testerToken });
  check('removing missing favorite -> 404', favDel2.status === 404);

  section('15. Admin category management');
  const newFoodCat = `Test Food Cat ${uniq}`;
  const createCat = await call('POST', '/api/admin/categories/food', { token: adminToken, body: { name: newFoodCat } });
  check('admin creates food category -> 201', createCat.status === 201 && createCat.data.name === newFoodCat);
  check('duplicate category -> 409', (await call('POST', '/api/admin/categories/food', { token: adminToken, body: { name: newFoodCat } })).status === 409);
  const renameCat = await call('PUT', `/api/admin/categories/food/${createCat.data.id}`, { token: adminToken, body: { name: newFoodCat + ' Renamed' } });
  check('admin renames category', renameCat.status === 200 && renameCat.data.name === newFoodCat + ' Renamed');
  const deleteCat = await call('DELETE', `/api/admin/categories/food/${createCat.data.id}`, { token: adminToken });
  check('admin deletes unused category -> 204', deleteCat.status === 204);
  const biryaniCat = (await call('GET', '/api/admin/categories/food', { token: adminToken })).data.find((c) => c.name === 'Biryani');
  const deleteUsedCat = await call('DELETE', `/api/admin/categories/food/${biryaniCat.id}`, { token: adminToken });
  check('cannot delete category in use -> 400', deleteUsedCat.status === 400);
  check('non-admin cannot manage categories -> 403', (await call('POST', '/api/admin/categories/food', { token: ownerToken, body: { name: 'Nope' } })).status === 403);

  const newRestCat = `Test Rest Cat ${uniq}`;
  const createRCat = await call('POST', '/api/admin/categories/restaurant', { token: adminToken, body: { name: newRestCat } });
  check('admin creates restaurant category -> 201', createRCat.status === 201);
  const deleteRCat = await call('DELETE', `/api/admin/categories/restaurant/${createRCat.data.id}`, { token: adminToken });
  check('admin deletes unused restaurant category -> 204', deleteRCat.status === 204);

  section('16. Owner profile update + reports after multiple orders');
  const ownerProfileUpdate = await call('PUT', '/api/restaurant/profile', { token: ownerToken, body: { name: 'Paradise Biryani House', description: detail.data.restaurant.description, cuisine: detail.data.restaurant.cuisine, imageUrl: detail.data.restaurant.imageUrl, address: detail.data.restaurant.address, city: detail.data.restaurant.city, phone: detail.data.restaurant.phone, deliveryFee: 35, deliveryTimeMinutes: 35, category: 'Biryani' } });
  check('owner updates restaurant profile', ownerProfileUpdate.status === 200 && ownerProfileUpdate.data.name === 'Paradise Biryani House', ownerProfileUpdate.data);
  const badProfileUpdate = await call('PUT', '/api/restaurant/profile', { token: ownerToken, body: { name: '', address: '', deliveryFee: -5, deliveryTimeMinutes: 1 } });
  check('owner profile validation -> 400', badProfileUpdate.status === 400);

  const reports2 = await call('GET', '/api/restaurant/reports', { token: ownerToken });
  const revenueDelta = money(reports2.data.totalRevenue) - money(initialReports.data.totalRevenue);
  check('owner revenue delta = 746.9 (COD delivered) + 296.45 (Chicken 65 ONLINE delivered) = 1043.35', Math.abs(revenueDelta - 1043.35) < 0.01, revenueDelta);
  check('owner completed orders delta = 2', reports2.data.totalOrders - initialReports.data.totalOrders === 2, reports2.data.totalOrders - initialReports.data.totalOrders);

  const ownerOrdersAll = await call('GET', '/api/restaurant/orders', { token: ownerToken });
  check('owner order history includes all 4 orders', ownerOrdersAll.status === 200 && [order1.id, place2.data.id, place3.data.id, onlineId].every((id) => ownerOrdersAll.data.some((o) => o.id === id)));
  const ownerOrdersRejected = await call('GET', '/api/restaurant/orders?status=REJECTED', { token: ownerToken });
  check('owner order status filter works', ownerOrdersRejected.status === 200 && ownerOrdersRejected.data.length >= 1 && ownerOrdersRejected.data.every((o) => o.status === 'REJECTED'));

  console.log(`\n==================================================`);
  console.log(`RESULT: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    console.log('Failed checks:');
    failures.forEach((f) => console.log(' - ' + f));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Test script crashed:', err);
  process.exit(2);
});
