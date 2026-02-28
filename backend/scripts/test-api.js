#!/usr/bin/env node

/**
 * API 冒烟测试脚本（支持 JWT 认证）
 * 用法: node scripts/test-api.js [BASE_URL]
 * 默认: http://localhost:3001
 */

const BASE = process.argv[2] || 'http://localhost:3001';

const results = [];
let authToken = '';

async function request(method, path, body, useAuth = false) {
  const url = `${BASE}${path}`;
  const headers = { 'Content-Type': 'application/json' };
  if (useAuth && authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(url, opts);
  const data = await res.json();
  return { status: res.status, data };
}

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, pass: true });
    console.log(`  ✓ ${name}`);
  } catch (err) {
    results.push({ name, pass: false, error: err.message });
    console.log(`  ✗ ${name} — ${err.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

async function run() {
  console.log(`\nAPI 冒烟测试 — ${BASE}\n`);

  // --- 公开接口 ---
  await test('健康检查 GET /api/health', async () => {
    const { status, data } = await request('GET', '/api/health');
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.status === 'ok', '期望 status=ok');
  });

  await test('获取餐厅列表 GET /api/restaurants', async () => {
    const { status, data } = await request('GET', '/api/restaurants');
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(Array.isArray(data.data) && data.data.length > 0, '期望返回非空数组');
  });

  await test('获取餐厅详情 GET /api/restaurants/1', async () => {
    const { status, data } = await request('GET', '/api/restaurants/1');
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(data.data && data.data.name, '期望返回餐厅信息');
  });

  await test('获取菜单 GET /api/restaurants/1/menu', async () => {
    const { status, data } = await request('GET', '/api/restaurants/1/menu');
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(Array.isArray(data.data) && data.data.length > 0, '期望返回分类+菜品');
  });

  // --- 验证码 + 认证 ---
  await test('发送验证码 POST /api/user/sendCode', async () => {
    const { status, data } = await request('POST', '/api/user/sendCode', { phone: '13800138001' });
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(data.data.mock_code && data.data.mock_code.length === 4, '期望返回 4 位验证码');
  });

  await test('已有用户登录（带验证码） POST /api/user/login', async () => {
    const sendRes = await request('POST', '/api/user/sendCode', { phone: '13800138001' });
    const mockCode = sendRes.data.data.mock_code;
    const { status, data } = await request('POST', '/api/user/login', { phone: '13800138001', code: mockCode });
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(data.data.token, '期望返回 JWT token');
    assert(data.data.user && data.data.user.id, '期望返回用户信息');
    assert(data.data.is_new_user === false, '期望 is_new_user=false');
    authToken = data.data.token;
  });

  await test('登录验证码校验 — 错误验证码', async () => {
    await request('POST', '/api/user/sendCode', { phone: '13800138001' });
    const { data } = await request('POST', '/api/user/login', { phone: '13800138001', code: '0000' });
    assert(data.code !== 0, '期望验证码错误');
  });

  await test('新手机号自动注册（带验证码）', async () => {
    const newPhone = '199' + String(Date.now()).slice(-8);
    const sendRes = await request('POST', '/api/user/sendCode', { phone: newPhone });
    const mockCode = sendRes.data.data.mock_code;
    const { status, data } = await request('POST', '/api/user/login', { phone: newPhone, code: mockCode });
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(data.data.is_new_user === true, '期望 is_new_user=true');
    assert(data.data.token, '期望返回 JWT token');
  });

  await test('快速登录（测试账号）POST /api/user/quickLogin', async () => {
    const { status, data } = await request('POST', '/api/user/quickLogin', { phone: '13800138001' });
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(data.data.token, '期望返回 JWT token');
  });

  await test('登录参数校验 — 空手机号', async () => {
    const { data } = await request('POST', '/api/user/login', { phone: '' });
    assert(data.code !== 0, '期望校验失败');
  });

  await test('登录参数校验 — 缺少验证码', async () => {
    const { data } = await request('POST', '/api/user/login', { phone: '13800138001' });
    assert(data.code !== 0, '期望校验失败');
  });

  // --- 需要认证的接口 ---
  await test('未认证访问受保护接口 — 返回 401', async () => {
    const { status } = await request('GET', '/api/orders', null, false);
    assert(status === 401, `期望 401，实际 ${status}`);
  });

  await test('获取情侣信息 GET /api/user/couple/info (JWT)', async () => {
    const { status, data } = await request('GET', '/api/user/couple/info', null, true);
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(data.data.partner, '期望返回伴侣信息');
  });

  await test('获取订单列表 GET /api/orders (JWT)', async () => {
    const { status, data } = await request('GET', '/api/orders', null, true);
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
  });

  await test('创建订单 POST /api/orders (JWT)', async () => {
    const order = {
      restaurant_id: 1,
      table_number: 'A1',
      note: '测试订单',
      items: [{ dish_id: 1, user_id: 1, quantity: 2 }],
    };
    const { status, data } = await request('POST', '/api/orders', order, true);
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(data.data.id, '期望返回订单ID');
  });

  await test('创建订单参数校验 — 缺少 items (JWT)', async () => {
    const { data } = await request('POST', '/api/orders', { restaurant_id: 1 }, true);
    assert(data.code !== 0, '期望校验失败');
  });

  // --- 云购物车（JWT 认证） ---
  await test('加入购物车 POST /api/cart/add (JWT)', async () => {
    const { status, data } = await request('POST', '/api/cart/add', {
      restaurant_id: 1, dish_id: 1, quantity: 2,
    }, true);
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(Array.isArray(data.data), '期望返回购物车数组');
  });

  await test('获取购物车 GET /api/cart (JWT)', async () => {
    const { status, data } = await request('GET', '/api/cart?restaurant_id=1', null, true);
    assert(status === 200, `期望 200，实际 ${status}`);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(Array.isArray(data.data) && data.data.length > 0, '期望购物车非空');
  });

  await test('更新购物车 POST /api/cart/update (JWT)', async () => {
    const { data } = await request('POST', '/api/cart/update', {
      restaurant_id: 1, dish_id: 1, quantity: 5,
    }, true);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    const item = data.data.find(i => i.dish_id === 1 && i.user_id === 1);
    assert(item && item.quantity === 5, '期望数量更新为5');
  });

  await test('清空购物车 POST /api/cart/clear (JWT)', async () => {
    const { data } = await request('POST', '/api/cart/clear', {
      restaurant_id: 1,
    }, true);
    assert(data.code === 0, `期望 code=0，实际 ${data.code}`);
    assert(Array.isArray(data.data) && data.data.length === 0, '期望购物车已空');
  });

  // 汇总
  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;
  console.log(`\n结果: ${passed} 通过, ${failed} 失败, 共 ${results.length} 项\n`);

  if (failed > 0) process.exit(1);
}

run().catch(err => {
  console.error('测试执行异常:', err);
  process.exit(1);
});
