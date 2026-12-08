/* 執行業務報酬 / 兼職薪資 扣繳與二代健保計算核心
 *
 * 法源（2026-12 查證）：
 * - 各類所得扣繳率標準 第2條第1項第8款：執行業務者之報酬按給付額扣取 10%
 * - 各類所得扣繳率標準 第13條：境內居住者每次應扣繳稅額不超過 2,000 元者，免予扣繳
 * - 薪資所得扣繳辦法 第6條：兼職所得及非每月給付之薪資，按給付額扣取 5%
 * - 全民健康保險補充保險費：費率 2.11%（110/1/1 起）
 *     執行業務收入：單次給付達 20,000 元起扣，單次以 1,000 萬元為限
 *     兼職所得：單次給付達當年度最低工資起扣（115 年 29,500 元；116 年起 30,900 元）
 *
 * 計算結果一律四捨五入至整數（元）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LaborFee = factory();
}(typeof self !== 'undefined' ? self : this, function () {

  var MIN_WAGE = { 114: 28590, 115: 29500, 116: 30900 };   // 月最低工資
  var NHI_RATE = 0.0211;
  var NHI_THRESHOLD_EXEC = 20000;      // 執行業務收入起扣
  var NHI_CAP_EXEC = 10000000;         // 執行業務單次上限
  var WITHHOLD_EXEC = 0.10;
  var WITHHOLD_SIDE = 0.05;
  var WITHHOLD_FLOOR = 2000;           // 應扣繳稅額 <= 2,000 免扣

  function round0(n) { return Math.round(n); }

  /**
   * @param {number} amount 給付金額
   * @param {'exec'|'side'|'royalty'} mode  exec=執行業務報酬, royalty=稿費(同 10%), side=兼職薪資
   * @param {number} minWage 當年度最低工資（兼職用）
   */
  function calc(amount, mode, minWage) {
    amount = Number(amount) || 0;
    if (amount < 0) amount = 0;

    var result = {
      amount: amount,
      mode: mode,
      withholding: 0,
      withholdingRule: '',
      nhi: 0,
      nhiBase: 0,
      nhiRule: '',
      net: 0,
      notes: []
    };

    // ---- 所得稅扣繳 ----
    if (mode === 'side') {
      var rawSide = amount * WITHHOLD_SIDE;
      if (rawSide <= WITHHOLD_FLOOR) {
        result.withholding = 0;
        result.withholdingRule = '按 5% 計算為 ' + round0(rawSide) +
          ' 元，未超過 2,000 元，免予扣繳（仍須列單申報）';
      } else {
        result.withholding = round0(rawSide);
        result.withholdingRule = '兼職／非每月給付薪資按 5% 扣取';
      }
    } else {
      var rawExec = amount * WITHHOLD_EXEC;
      if (rawExec <= WITHHOLD_FLOOR) {
        result.withholding = 0;
        result.withholdingRule = '按 10% 計算為 ' + round0(rawExec) +
          ' 元，未超過 2,000 元，免予扣繳（仍須列單申報）';
      } else {
        result.withholding = round0(rawExec);
        result.withholdingRule = '執行業務報酬按 10% 扣取';
      }
    }

    // ---- 二代健保補充保費 ----
    if (mode === 'side') {
      var mw = minWage || MIN_WAGE[115];
      if (amount >= mw) {
        result.nhiBase = amount;
        result.nhi = round0(amount * NHI_RATE);
        result.nhiRule = '兼職所得單次給付達最低工資 ' + mw + ' 元，按 2.11% 扣取';
      } else {
        result.nhiRule = '未達最低工資 ' + mw + ' 元，免扣補充保費';
      }
    } else {
      if (amount >= NHI_THRESHOLD_EXEC) {
        result.nhiBase = Math.min(amount, NHI_CAP_EXEC);
        result.nhi = round0(result.nhiBase * NHI_RATE);
        result.nhiRule = '單次給付達 20,000 元，按 2.11% 扣取' +
          (amount > NHI_CAP_EXEC ? '（以 1,000 萬元為上限）' : '');
      } else {
        result.nhiRule = '單次給付未達 20,000 元，免扣補充保費';
      }
    }

    result.net = amount - result.withholding - result.nhi;

    // ---- 給付方要注意的事 ----
    if (result.withholding === 0) result.notes.push('免扣繳不等於免申報：每年 1 月底前仍須申報免扣繳憑單。');
    if (mode === 'royalty') result.notes.push('稿費、版稅等另有每年 18 萬元定額免稅，於綜合所得稅結算申報時扣除，不影響此處扣繳。');
    if (mode === 'side') result.notes.push('兼職所得之補充保費門檻每年隨最低工資調整，跨年度請切換年度。');
    result.notes.push('本工具為試算；實際扣繳義務與金額以給付時法令及主管機關解釋為準。');

    return result;
  }

  return { calc: calc, MIN_WAGE: MIN_WAGE, NHI_RATE: NHI_RATE,
           NHI_THRESHOLD_EXEC: NHI_THRESHOLD_EXEC, NHI_CAP_EXEC: NHI_CAP_EXEC,
           WITHHOLD_EXEC: WITHHOLD_EXEC, WITHHOLD_SIDE: WITHHOLD_SIDE,
           WITHHOLD_FLOOR: WITHHOLD_FLOOR };
}));
