/* 計算器驗收考卷：邊界值必須逐一符合法規推導出的答案。
 * 執行：node test_calc.js
 */
const { calc, MIN_WAGE } = require('./calc.js');

let pass = 0, fail = 0;

function eq(name, got, want) {
  const ok = got === want;
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}: 期望 ${want}，實得 ${got}`);
  ok ? pass++ : fail++;
}

// ---- 執行業務報酬（10% 扣繳 / 20,000 起扣補充保費）----
const execCases = [
  // amount, 扣繳, 補充保費, 實領
  [10000,    0,     0,   10000],
  [19999,    0,     0,   19999],
  [20000,    0,   422,   19578],   // 10% = 2,000 剛好免扣；補充保費 20,000×2.11%
  [20001, 2000,   422,   17579],   // 10% = 2,000.1 超過免扣線
  [30000, 3000,   633,   26367],
  [50000, 5000,  1055,   43945],
  [100000, 10000, 2110,  87890],
];
console.log('== 執行業務報酬 ==');
for (const [amt, wh, nhi, net] of execCases) {
  const r = calc(amt, 'exec', MIN_WAGE[115]);
  eq(`${amt} 元 扣繳`, r.withholding, wh);
  eq(`${amt} 元 補充保費`, r.nhi, nhi);
  eq(`${amt} 元 實領`, r.net, net);
}

// ---- 兼職薪資（5% 扣繳 / 最低工資 29,500 起扣補充保費）----
console.log('== 兼職薪資（115 年最低工資 29,500）==');
const sideCases = [
  [39999,    0,   844,   39155],   // 5% = 1,999.95 免扣；但已達最低工資，補充保費全額計
  [40000,    0,   844,   39156],   // 5% = 2,000 仍免扣；補充保費起扣
  [40001, 2000,  844,   37157],    // 5% = 2,000.05 需扣
  [29500,    0,  622,   28878],    // 剛好達最低工資門檻
  [29499,    0,     0,   29499],   // 差 1 元，免扣補充保費
];
for (const [amt, wh, nhi, net] of sideCases) {
  const r = calc(amt, 'side', MIN_WAGE[115]);
  eq(`${amt} 元 扣繳`, r.withholding, wh);
  eq(`${amt} 元 補充保費`, r.nhi, nhi);
  eq(`${amt} 元 實領`, r.net, net);
}

// ---- 上限與異常輸入 ----
console.log('== 邊界與異常 ==');
eq('執行業務 1,000 萬 補充保費上限',
   calc(12000000, 'exec', MIN_WAGE[115]).nhi, 211000);
eq('負數視為 0', calc(-500, 'exec', MIN_WAGE[115]).amount, 0);
eq('空值視為 0', calc('', 'exec', MIN_WAGE[115]).amount, 0);
eq('字串數字可解析', calc('30000', 'exec', MIN_WAGE[115]).withholding, 3000);

// ---- 一致性：三項加總必須等於給付額 ----
console.log('== 會計恆等式 ==');
let identityOk = true;
for (let amt = 0; amt <= 200000; amt += 137) {
  for (const mode of ['exec', 'side', 'royalty']) {
    const r = calc(amt, mode, MIN_WAGE[115]);
    if (r.withholding + r.nhi + r.net !== amt) { identityOk = false; console.log(`  破口: ${amt} ${mode}`); }
  }
}
console.log(`[${identityOk ? 'PASS' : 'FAIL'}] 扣繳 + 補充保費 + 實領 = 給付額（0–200,000，三種模式）`);
identityOk ? pass++ : fail++;

console.log(`\n總結果: ${pass} 通過 / ${fail} 失敗`);
process.exit(fail === 0 ? 0 : 1);
