(function () {
  'use strict';

  var NS = 'fsa_mvp_';
  var API_BASE = window.FSA_API_BASE || ''; // 预留：后续接入后端后改成 https://api.example.com

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v) {
    var key = NS + k;
    if (arguments.length === 1) { try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  }
  function todayPlus(days) { var d = new Date(); d.setDate(d.getDate() + (days || 1)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function ensureCss() {
    if ($('#fsa-mvp-css')) return;
    var css = document.createElement('style');
    css.id = 'fsa-mvp-css';
    css.textContent = [
      '#fsaMvpToast{position:fixed;left:50%;bottom:86px;transform:translateX(-50%) translateY(20px);z-index:9999;background:#10201c;color:#eafffa;border:1px solid rgba(45,212,191,.35);padding:10px 14px;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:.18s;max-width:min(520px,86vw);font-size:13px}',
      '#fsaMvpToast.show{opacity:1;transform:translateX(-50%) translateY(0)}',
      '.fsa-mvp-mask{position:fixed;inset:0;background:rgba(8,20,17,.48);backdrop-filter:blur(3px);z-index:1000;display:none;align-items:center;justify-content:center;padding:20px}',
      '.fsa-mvp-mask.show{display:flex}',
      '.fsa-mvp-card{width:min(560px,100%);max-height:86vh;overflow:auto;background:var(--panel,#fff);color:var(--text,#12211d);border:1px solid var(--line,#e2eae7);border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.32)}',
      '.fsa-mvp-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:18px 20px 12px;border-bottom:1px solid var(--line,#e2eae7);position:sticky;top:0;background:var(--panel,#fff);z-index:2}',
      '.fsa-mvp-head h3{margin:0;font-size:17px}.fsa-mvp-head p{margin:4px 0 0;color:var(--muted,#6b7f79);font-size:12.5px}',
      '.fsa-mvp-x{border:1px solid var(--line,#e2eae7);border-radius:10px;width:34px;height:34px;line-height:1}',
      '.fsa-mvp-body{padding:16px 20px 20px;display:grid;gap:12px}',
      '.fsa-mvp-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.fsa-mvp-grid .full{grid-column:1/-1}',
      '.fsa-mvp-field{display:grid;gap:6px}.fsa-mvp-field span{font-size:12px;color:var(--muted,#6b7f79);font-weight:600}',
      '.fsa-mvp-field input,.fsa-mvp-field select,.fsa-mvp-field textarea{width:100%;border:1px solid var(--line,#e2eae7);background:var(--panel-2,#fbfdfc);color:var(--text,#12211d);border-radius:11px;padding:10px 12px;outline:none}',
      '.fsa-mvp-field textarea{min-height:82px;resize:vertical}.fsa-mvp-field input:focus,.fsa-mvp-field select:focus,.fsa-mvp-field textarea:focus{border-color:var(--brand,#0d9488);box-shadow:0 0 0 3px color-mix(in srgb,var(--brand,#0d9488) 15%,transparent)}',
      '.fsa-mvp-actions{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap}.fsa-mvp-btn{border:1px solid var(--line,#e2eae7);background:var(--panel-2,#fbfdfc);color:var(--text,#12211d);border-radius:11px;padding:10px 14px;font-weight:700}.fsa-mvp-btn.primary{background:var(--brand,#0d9488);border-color:var(--brand,#0d9488);color:#fff}',
      '.fsa-mvp-note{font-size:12px;color:var(--muted,#6b7f79);background:var(--brand-soft,#e6f6f3);border:1px solid color-mix(in srgb,var(--brand,#0d9488) 20%,transparent);padding:10px 12px;border-radius:12px}',
      '.fsa-visit-item{border:1px solid var(--line,#e2eae7);border-radius:14px;padding:12px;display:grid;gap:6px;background:var(--panel-2,#fbfdfc)}',
      '.fsa-visit-item b{font-size:14px}.fsa-visit-item small{color:var(--muted,#6b7f79)}',
      '.fsa-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 9px;font-size:12px;border:1px solid var(--line,#e2eae7);color:var(--muted,#6b7f79)}',
      '@media (max-width:560px){.fsa-mvp-grid{grid-template-columns:1fr}}'
    ].join('\n');
    document.head.appendChild(css);
  }

  function toast(msg) {
    var t = $('#fsaMvpToast');
    if (!t) { t = document.createElement('div'); t.id = 'fsaMvpToast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function modal(html) {
    ensureCss();
    var mask = $('#fsaMvpMask');
    if (!mask) {
      mask = document.createElement('div');
      mask.id = 'fsaMvpMask';
      mask.className = 'fsa-mvp-mask';
      mask.innerHTML = '<div class="fsa-mvp-card" role="dialog" aria-modal="true"></div>';
      document.body.appendChild(mask);
      mask.addEventListener('click', function (e) { if (e.target === mask) closeModal(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    }
    var card = $('.fsa-mvp-card', mask);
    card.innerHTML = html;
    mask.classList.add('show');
    var first = $('input,select,textarea,button.primary', card);
    if (first) setTimeout(function(){ first.focus(); }, 30);
  }
  function closeModal() { var m = $('#fsaMvpMask'); if (m) m.classList.remove('show'); }
  function head(title, sub) {
    return '<div class="fsa-mvp-head"><div><h3>' + esc(title) + '</h3>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div><button class="fsa-mvp-x" data-mvp-close aria-label="关闭">✕</button></div>';
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-mvp-close]')) closeModal(); });

  function session() { return store('session'); }
  function refreshAuthUI() {
    var b = $('#mvpLoginBtn');
    if (!b) return;
    var s = session();
    b.textContent = s ? '👤 ' + (s.phone || '我的') : '👤 登录';
    b.title = s ? '查看登录状态 / 退出' : '演示登录（本地存储，不发送短信）';
  }

  function showLogin() {
    var s = session();
    if (s) {
      modal(head('登录状态', '当前为本地演示账号，数据只保存在这台设备的浏览器里。') +
        '<div class="fsa-mvp-body"><div class="fsa-mvp-note">已登录手机号：' + esc(s.phone) + '<br>后续接入后端后，这里换成短信验证码 + JWT 会话。</div>' +
        '<div class="fsa-mvp-actions"><button class="fsa-mvp-btn" data-mvp-logout>退出登录</button><button class="fsa-mvp-btn primary" data-mvp-close>完成</button></div></div>');
      return;
    }
    modal(head('登录 / 注册', '验证码直接显示在页面中，仅用于打通本地流程。') +
      '<div class="fsa-mvp-body">' +
        '<div class="fsa-mvp-grid"><label class="fsa-mvp-field"><span>手机号</span><input id="mvpPhone" inputmode="tel" maxlength="11" placeholder="请输入 11 位手机号"></label>' +
        '<label class="fsa-mvp-field"><span>验证码</span><input id="mvpCode" inputmode="numeric" maxlength="6" placeholder="6 位验证码"></label></div>' +
        '<div class="fsa-mvp-actions"><button class="fsa-mvp-btn" id="mvpSendCode">获取验证码</button><button class="fsa-mvp-btn primary" id="mvpDoLogin">登录</button></div>' +
        '<div class="fsa-mvp-note">没有短信服务商前，不要把验证码展示在生产环境；正式版应使用运营商短信 + 图形/行为验证码防刷。</div>' +
      '</div>');
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.id === 'mvpLoginBtn') { showLogin(); return; }
    if (t.id === 'mvpSendCode') {
      var phone = ($('#mvpPhone') && $('#mvpPhone').value || '').replace(/\D/g, '');
      if (!/^1\d{10}$/.test(phone)) { toast('请输入正确的 11 位手机号'); return; }
      var code = String(Math.floor(100000 + Math.random() * 900000));
      store('pending_code', { phone: phone, code: code, exp: Date.now() + 5 * 60 * 1000 });
      toast('演示验证码：' + code + '（5 分钟内有效）');
      return;
    }
    if (t.id === 'mvpDoLogin') {
      var phone = ($('#mvpPhone') && $('#mvpPhone').value || '').replace(/\D/g, '');
      var code = ($('#mvpCode') && $('#mvpCode').value || '').trim();
      var pending = store('pending_code');
      if (!/^1\d{10}$/.test(phone)) { toast('请输入正确的手机号'); return; }
      if (!pending || pending.phone !== phone || pending.code !== code || pending.exp < Date.now()) { toast('验证码不正确或已过期'); return; }
      store('session', { phone: phone, name: '租客', createdAt: new Date().toISOString() });
      store('pending_code', null);
      refreshAuthUI(); closeModal(); toast('登录成功');
      return;
    }
    if (t.closest && t.closest('[data-mvp-logout]')) { store('session', null); refreshAuthUI(); closeModal(); toast('已退出登录'); return; }
    var sweepBtn = t.closest && t.closest('[data-act="sweep"]');
    if (sweepBtn) {
      var card = sweepBtn.closest('#cards .card');
      var id = card && card.dataset.id;
      showSweepRecommend(id);
    }
  });

  function listingById(id) {
    if (window.LISTINGS) return LISTINGS.find(function (x) { return String(x.id) === String(id); });
    return null;
  }

  function showSweepRecommend(id) {
    var it = listingById(id);
    if (!it) { toast('未找到房源'); return; }
    modal(head('推荐线下扫楼', it.community + ' · ' + it.district + ' ' + it.zone) +
      '<div class="fsa-mvp-body">' +
        '<div class="fsa-mvp-note">本软件只提供大概租房位置参考，不提供在线预约看房；推荐直接去线下扫楼，实地找房更靠谱。</div>' +
        '<div class="fsa-visit-item"><b>扫楼目标位置</b><small>' + esc(it.addr) + '</small>' +
          '<a href="' + esc(it.amap) + '" target="_blank" rel="noopener">在高德地图中打开 ↗</a></div>' +
        '<div class="fsa-visit-item"><b>扫楼小贴士</b>' +
          '<small>① 到楼栋门口、公告栏找“招租 / 出租”广告；</small>' +
          '<small>② 问保安、物业或一楼便利店老板，常有整栋房源信息；</small>' +
          '<small>③ 拨打广告电话，确认租金、押金和是否还有空房；</small>' +
          '<small>④ 实地看房、核验房东身份后再谈钱。</small></div>' +
        '<div class="fsa-mvp-note">安全提醒：未实地看房前，不要支付定金、押金或任何“留房费”。</div>' +
        '<div class="fsa-mvp-actions"><button class="fsa-mvp-btn primary" data-mvp-close>知道了</button></div>' +
      '</div>');
  }

  function enqueue(job) {
    var q = store('outbox') || [];
    q.push({ id: 'j_' + Date.now().toString(36), createdAt: new Date().toISOString(), status: 'pending', job: job });
    store('outbox', q);
  }

  function needLogin(actionName) {
    if (session()) return true;
    showLogin();
    toast('请先登录后再' + actionName);
    return false;
  }
  function field(label, inner, full) { return '<label class="fsa-mvp-field' + (full ? ' full' : '') + '"><span>' + esc(label) + '</span>' + inner + '</label>'; }
  function input(id, attrs, value) { return '<input id="' + id + '" ' + (attrs || '') + (value ? ' value="' + esc(value) + '"' : '') + '>'; }
  function textarea(id, ph) { return '<textarea id="' + id + '" placeholder="' + esc(ph || '') + '"></textarea>'; }
  function select(id, options) { return '<select id="' + id + '">' + options.map(function(o){ return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join('') + '</select>'; }
  function saveRecord(key, rec, jobType) {
    var list = store(key) || [];
    list.unshift(rec);
    store(key, list);
    enqueue({ type: jobType, payload: rec });
    refreshWorkspaceBadge();
    return rec;
  }
  function recordShell(title, sub, body, actions) {
    modal(head(title, sub) + '<div class="fsa-mvp-body">' + body + '<div class="fsa-mvp-actions">' + (actions || '<button class="fsa-mvp-btn primary" data-mvp-close>完成</button>') + '</div></div>');
  }
  function miniList(key, emptyText, renderItem) {
    var list = store(key) || [];
    if (!list.length) return '<div class="fsa-mvp-note">' + esc(emptyText) + '</div>';
    return list.slice(0, 20).map(renderItem).join('');
  }
  function statusPill(s) { return '<span class="fsa-pill">' + esc(s || 'pending_sync') + '</span>'; }

  function showPublish() {
    if (!needLogin('发布房源')) return;
    recordShell('发布房源', '先进入平台审核队列；正式版需上传产权/委托证明与实拍图。',
      '<div class="fsa-mvp-grid">' +
        field('小区 / 城中村', input('pubCommunity','placeholder="如：桂城 · 万科金色家园"')) +
        field('行政区', select('pubDistrict',['南海区','禅城区','顺德区','三水区','高明区'])) +
        field('出租方式', select('pubRentType',['整租','合租','短租'])) +
        field('月租（元）', input('pubPrice','type="number" min="0" step="50" placeholder="1500"')) +
        field('户型', input('pubLayout','placeholder="1室1厅"')) +
        field('面积（㎡）', input('pubArea','type="number" min="0" step="1" placeholder="45"')) +
        field('联系电话', input('pubPhone','inputmode="tel" maxlength="11" value="' + esc((session()||{}).phone || '') + '"')) +
        field('可入住时间', input('pubMovein','type="date" value="' + todayPlus(7) + '"')) +
        field('房源说明', textarea('pubDesc','补充楼层、电梯、朝向、水电、押金、是否实拍等。'), true) +
      '</div><div class="fsa-mvp-note">提示：虚假房源、隔断违规房、引导站外转账会被下架并限制发布。</div>',
      '<button class="fsa-mvp-btn" data-mvp-close>取消</button><button class="fsa-mvp-btn primary" id="savePublish">提交审核</button>');
    $('#savePublish').onclick = function () {
      var rec = { id:'l_'+Date.now().toString(36), community:$('#pubCommunity').value.trim(), district:$('#pubDistrict').value, rentType:$('#pubRentType').value, price:Number($('#pubPrice').value||0), layout:$('#pubLayout').value.trim(), area:Number($('#pubArea').value||0), phone:($('#pubPhone').value||'').replace(/\D/g,''), movein:$('#pubMovein').value, desc:$('#pubDesc').value.trim(), status:'pending_review', createdAt:new Date().toISOString() };
      if (!rec.community || !rec.price || !/^1\d{10}$/.test(rec.phone)) { toast('请完善小区、月租和 11 位手机号'); return; }
      saveRecord('my_listings', rec, 'listing.create'); closeModal(); toast('已提交到本地审核队列'); showWorkspace('publish');
    };
  }

  function showContract() {
    if (!needLogin('生成合同草稿')) return;
    var appointments = store('visits') || [];
    var opts = ['自定义房源'].concat(appointments.map(function(v){ return v.community + '（' + v.date + ' ' + v.time + '）'; }));
    recordShell('电子合同草稿', '预览版仅生成文本草稿；正式版接电子签、身份核验与存证。', 
      '<div class="fsa-mvp-grid">' +
        field('关联房源', select('conRef', opts)) +
        field('出租方', input('conLandlord','placeholder="房东/机构姓名"')) +
        field('承租方', input('conTenant','value="'+esc((session()||{}).name || '租客')+'"')) +
        field('月租（元）', input('conPrice','type="number" min="0" step="50" placeholder="1500"')) +
        field('押金（元）', input('conDeposit','type="number" min="0" step="50" placeholder="3000"')) +
        field('租期开始', input('conStart','type="date" value="'+todayPlus(1)+'"')) +
        field('租期结束', input('conEnd','type="date" value="'+todayPlus(366)+'"')) +
        field('补充条款', textarea('conTerms','水电、物业、维修责任、转租、退租结算等。'), true) +
      '</div>',
      '<button class="fsa-mvp-btn" data-mvp-close>取消</button><button class="fsa-mvp-btn primary" id="saveContract">生成草稿</button>');
    $('#saveContract').onclick = function () {
      var price=Number($('#conPrice').value||0), deposit=Number($('#conDeposit').value||0);
      var text='佛山市房屋租赁合同草稿\n出租方：'+($('#conLandlord').value.trim()||'____')+'\n承租方：'+($('#conTenant').value.trim()||'____')+'\n关联：'+$('#conRef').value+'\n月租：¥'+(price||'____')+'，押金：¥'+(deposit||'____')+'\n租期：'+$('#conStart').value+' 至 '+$('#conEnd').value+'\n补充条款：'+($('#conTerms').value.trim()||'无')+'\n\n请在正式签署前核验房源、出租方身份与费用明细。';
      var rec={ id:'c_'+Date.now().toString(36), ref:$('#conRef').value, landlord:$('#conLandlord').value.trim(), tenant:$('#conTenant').value.trim(), price:price, deposit:deposit, start:$('#conStart').value, end:$('#conEnd').value, terms:$('#conTerms').value.trim(), draft:text, status:'draft', createdAt:new Date().toISOString() };
      if (!price || !rec.start || !rec.end) { toast('请填写月租与租期'); return; }
      saveRecord('contracts', rec, 'contract.draft'); closeModal(); previewText('合同草稿', text); refreshWorkspaceBadge();
    };
  }

  function showBill() {
    if (!needLogin('记一笔账单')) return;
    recordShell('账单 / 交租提醒', '本地记录租金、水电、押金；正式版接支付与发票。', 
      '<div class="fsa-mvp-grid">' +
        field('类型', select('billType',['租金','押金','水费','电费','燃气费','物业费','宽带费','维修费'])) +
        field('金额（元）', input('billAmount','type="number" min="0" step="0.01" placeholder="1500"')) +
        field('应付日期', input('billDue','type="date" value="'+todayPlus(30)+'"')) +
        field('状态', select('billStatus',['待支付','已支付','已逾期'])) +
        field('备注', input('billNote','placeholder="如：2026年1月租金"')) +
      '</div>',
      '<button class="fsa-mvp-btn" data-mvp-close>取消</button><button class="fsa-mvp-btn primary" id="saveBill">保存账单</button>');
    $('#saveBill').onclick=function(){ var rec={ id:'b_'+Date.now().toString(36), type:$('#billType').value, amount:Number($('#billAmount').value||0), due:$('#billDue').value, status:$('#billStatus').value, note:$('#billNote').value.trim(), createdAt:new Date().toISOString() }; if(!rec.amount||!rec.due){toast('请填写金额和应付日期');return;} saveRecord('bills',rec,'bill.create'); closeModal(); toast('账单已保存'); showWorkspace('bill'); };
  }

  function showRepair() {
    if (!needLogin('提交报修')) return;
    recordShell('报修', '正式版可推送房东/物业并跟踪处理状态。', 
      '<div class="fsa-mvp-grid">' +
        field('报修项目', select('repItem',['水管/水龙头','电路/灯具','门窗','家电','网络','墙面/地面','其他'])) +
        field('紧急程度', select('repUrgent',['普通','较急','紧急'])) +
        field('期望上门日期', input('repDate','type="date" value="'+todayPlus(1)+'"')) +
        field('问题描述', textarea('repDesc','请描述位置、故障现象、是否影响居住安全。'), true) +
      '</div>',
      '<button class="fsa-mvp-btn" data-mvp-close>取消</button><button class="fsa-mvp-btn primary" id="saveRepair">提交报修</button>');
    $('#saveRepair').onclick=function(){ var rec={ id:'rp_'+Date.now().toString(36), item:$('#repItem').value, urgent:$('#repUrgent').value, date:$('#repDate').value, desc:$('#repDesc').value.trim(), status:'open', createdAt:new Date().toISOString() }; if(!rec.desc){toast('请描述报修问题');return;} saveRecord('repairs',rec,'repair.create'); closeModal(); toast('报修已提交'); showWorkspace('repair'); };
  }

  function showReport(id) {
    var it = listingById(id);
    recordShell('举报房源', it ? (it.community + ' · ' + it.district + ' ' + it.zone) : '举报问题内容', 
      '<div class="fsa-mvp-grid">' +
        field('举报类型', select('repType',['虚假房源','价格异常','联系方式无效','疑似诈骗','违规隔断','图片盗用'])) +
        field('联系方式（选填）', input('repPhone','inputmode="tel" maxlength="11" placeholder="便于平台回访"')) +
        field('详细说明', textarea('repDetail','请描述问题，平台会优先处理疑似诈骗与虚假房源。'), true) +
      '</div>',
      '<button class="fsa-mvp-btn" data-mvp-close>取消</button><button class="fsa-mvp-btn primary" id="saveReport">提交举报</button>');
    $('#saveReport').onclick=function(){ var rec={ id:'rp_'+Date.now().toString(36), targetId:it?it.id:'', community:it?it.community:'', type:$('#repType').value, phone:($('#repPhone').value||'').replace(/\D/g,''), detail:$('#repDetail').value.trim(), status:'open', createdAt:new Date().toISOString() }; if(!rec.detail){toast('请填写举报说明');return;} saveRecord('reports',rec,'report.create'); closeModal(); toast('已收到举报，平台审核后会处理'); };
  }

  function previewText(title, text) {
    recordShell(title, '可复制到备忘录；正式版将接电子签。', '<label class="fsa-mvp-field full"><span>草稿内容</span><textarea id="previewText" readonly>'+esc(text)+'</textarea></label><div class="fsa-mvp-actions"><button class="fsa-mvp-btn" id="copyPreview">复制</button><button class="fsa-mvp-btn primary" data-mvp-close>关闭</button></div>');
    $('#copyPreview').onclick=function(){ var ta=$('#previewText'); ta.select(); try{ document.execCommand('copy'); toast('已复制草稿'); }catch(e){ toast('复制失败，请手动选择复制'); } };
  }

  function showWorkspace(tab) {
    var tabs = [
      ['publish','发布'],['contract','合同'],['bill','账单'],['repair','报修'],['report','举报']
    ];
    var counts = {
      publish:(store('my_listings')||[]).length,
      contract:(store('contracts')||[]).length, bill:(store('bills')||[]).length, repair:(store('repairs')||[]).length,
      report:(store('reports')||[]).length
    };
    var nav = tabs.map(function(t){ return '<button class="fsa-mvp-btn ' + (tab===t[0]?'primary':'') + '" data-ws="'+t[0]+'">'+t[1]+' '+(counts[t[0]]||0)+'</button>'; }).join('');
    var body='';
    if (tab==='publish') body=miniList('my_listings','暂无发布记录。', function(v){ return '<div class="fsa-visit-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(v.community)+'</b>'+statusPill(v.status)+'</div><small>'+esc(v.district+' · '+v.rentType+' · ¥'+v.price+' · '+v.phone)+'</small><small>'+esc(v.desc||'')+'</small></div>'; });
    if (tab==='contract') body=miniList('contracts','暂无合同草稿。', function(v){ return '<div class="fsa-visit-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(v.ref)+'</b>'+statusPill(v.status)+'</div><small>'+esc('月租¥'+v.price+' 押金¥'+v.deposit+' '+v.start+' 至 '+v.end)+'</small></div>'; });
    if (tab==='bill') body=miniList('bills','暂无账单。', function(v){ return '<div class="fsa-visit-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(v.type)+' ¥'+esc(v.amount)+'</b>'+statusPill(v.status)+'</div><small>'+esc('应付 '+v.due+(v.note?' · '+v.note:''))+'</small></div>'; });
    if (tab==='repair') body=miniList('repairs','暂无报修。', function(v){ return '<div class="fsa-visit-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(v.item)+'</b>'+statusPill(v.status)+'</div><small>'+esc(v.urgent+' · '+v.date)+'</small><small>'+esc(v.desc||'')+'</small></div>'; });
    if (tab==='report') body=miniList('reports','暂无举报。', function(v){ return '<div class="fsa-visit-item"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(v.community||v.type)+'</b>'+statusPill(v.status)+'</div><small>'+esc(v.type+(v.phone?' · '+v.phone:''))+'</small><small>'+esc(v.detail||'')+'</small></div>'; });
    recordShell('我的租房工作台', '本地数据总览；接后端后这里会变成真正的个人中心。', '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">'+nav+'</div>'+body, '<button class="fsa-mvp-btn primary" data-mvp-close>关闭</button>');
  }

  function refreshWorkspaceBadge() {
    var b=$('#mvpWorkspaceBtn'); if(!b) return;
    var total=(store('my_listings')||[]).length+(store('contracts')||[]).length+(store('bills')||[]).length+(store('repairs')||[]).length+(store('reports')||[]).length;
    b.textContent='☰ 我的'+(total?' '+total:'');
  }

  document.addEventListener('click', function(e){
    var t=e.target;
    if (t.id==='mvpPublishBtn') { showPublish(); return; }
    if (t.id==='mvpWorkspaceBtn') { showWorkspace('publish'); return; }
    var ws=t.closest && t.closest('[data-ws]'); if (ws) { showWorkspace(ws.getAttribute('data-ws')); return; }
    var r=t.closest && t.closest('[data-act="report"]'); if (r) { var card=r.closest('#cards .card'); showReport(card && card.dataset.id); return; }
  });

  ensureCss(); refreshAuthUI(); refreshWorkspaceBadge();
})();