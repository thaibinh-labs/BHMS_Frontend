// Isolated review prototype. All data and saves below are simulated in memory.
const root = document.querySelector('#prototype');
const params = new URLSearchParams(location.search);
let screen = params.get('screen') || 'home';
let direction = params.get('direction') || 'ledger';
let mobile = params.get('device') === 'mobile';
let dark = params.get('theme') === 'dark';
let listTab = 'members';
let globalScope = false;
let dirty = true;
let draftRole = 'Manager';
let roleName = '';
let viewingRole = false;
let grants = new Set(['tenant.manage']);
let roleKeys = new Set(['property.read', 'tenant.read']);
const people = [
  { name: 'Nguyễn Minh Anh', initials: 'MA', active: true },
  { name: 'Trần Thu Hà', initials: 'TH', active: true },
  { name: 'Lê Hoàng Nam', initials: 'HN', active: true },
  { name: 'Phạm Mai Linh', initials: 'ML', active: false },
];
let person = people[0];
let baseline = ['property.read', 'property.manage', 'tenant.read', 'contract.read', 'invoice.read', 'report.operational.read'];
const rolePermissions = {
  Manager: [...baseline],
  Cashier: ['property.read', 'invoice.read', 'payment.record'],
  'Tra cứu khu trọ': ['property.read', 'tenant.read'],
};
const roles = [
  { name: 'Manager', kind: 'Vai trò dùng chung', count: 6 },
  { name: 'Cashier', kind: 'Vai trò dùng chung', count: 3 },
  { name: 'Tra cứu khu trọ', kind: 'Vai trò khu trọ', count: 2 },
];
const groups = [
  { name: 'Khu trọ & người thuê', rows: [
    ['property.read', 'Xem khu trọ'], ['property.manage', 'Quản lý khu trọ'],
    ['tenant.read', 'Xem người thuê'], ['tenant.manage', 'Quản lý người thuê'],
    ['tenant.sensitive.read', 'Xem thông tin nhạy cảm của người thuê'],
  ] },
  { name: 'Hợp đồng & tài chính', rows: [
    ['contract.read', 'Xem hợp đồng'], ['contract.manage', 'Quản lý hợp đồng'],
    ['deposit.record', 'Ghi nhận tiền cọc'], ['billing.read', 'Xem điện nước và dịch vụ'],
    ['billing.manage', 'Quản lý điện nước và dịch vụ'], ['invoice.read', 'Xem hóa đơn'],
    ['invoice.manage', 'Quản lý hóa đơn'], ['payment.record', 'Ghi nhận thanh toán'],
  ] },
  { name: 'Quản trị & báo cáo', rows: [
    ['access.users.manage', 'Quản lý thành viên'], ['access.roles.manage', 'Quản lý vai trò'],
    ['audit.read', 'Xem nhật ký'], ['report.operational.read', 'Xem báo cáo vận hành'],
    ['report.financial.read', 'Xem báo cáo tài chính'],
  ] },
];
const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  building: '<rect x="4" y="3" width="16" height="19" rx="2"/><path d="M9 22v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8m-8 4h6"/>',
  meter: '<circle cx="12" cy="12" r="9"/><path d="m12 12 4-4M8 17h8"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  alert: '<path d="m10.3 3.7-8.6 15a2 2 0 0 0 1.7 3h17.2a2 2 0 0 0 1.7-3l-8.6-15a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  moon: '<path d="M20.9 13A9 9 0 1 1 11 3.1 7 7 0 0 0 20.9 13Z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
};
function icon(name, extra = '') { return `<svg aria-hidden="true" class="icon ${extra}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.info}</svg>`; }
function escapeText(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function badge(label, tone = '', glyph = '') { return `<span class="badge ${tone}">${glyph ? icon(glyph) : ''}${label}</span>`; }
function button(label, action, kind = '', glyph = '', extra = '') { return `<button class="btn ${kind}" data-action="${action}" ${extra}>${glyph ? icon(glyph) : ''}${label}</button>`; }
function heading(title, subtitle, action = '') { return `<div class="page-heading"><div><h1>${title}</h1><p class="muted body-copy">${subtitle}</p></div>${action}</div>`; }
function breadcrumb(label) { return `<nav class="crumb" aria-label="Đường dẫn"><a href="#home" data-go="home">Không gian làm việc</a>${icon('chevron')}<a href="#members" data-go="members">Thành viên & quyền</a>${label ? `${icon('chevron')}<span>${label}</span>` : ''}</nav>`; }
function sidebar() {
  const nav = (label, target, glyph, unavailable = false) => `<button class="nav-item ${!unavailable && ((screen === 'home' && target === 'home') || (screen !== 'home' && target === 'members')) ? 'current' : ''}" ${unavailable ? 'disabled aria-disabled="true"' : `data-go="${target}"`}>${icon(glyph)}<span>${label}</span>${unavailable ? '<span class="soon">Chưa mở</span>' : ''}</button>`;
  return `<aside class="sidebar" aria-label="Điều hướng chính"><div><div class="brand"><img src="rentix-mark.png" alt=""><span>Rentix</span></div><p class="brand-caption">Property operations</p></div><div class="nav-group"><h2>Không gian làm việc</h2>${nav('Trang chủ','home','grid')}${nav('Thành viên & quyền','members','shield')}</div><div class="nav-group"><h2>Vận hành</h2>${nav('Khu trọ & phòng','','building',true)}${nav('Người thuê','','users',true)}${nav('Hợp đồng & tiền cọc','','file',true)}${nav('Điện nước & dịch vụ','','meter',true)}${nav('Hóa đơn & thanh toán','','file',true)}</div><div class="sidebar-footer">Rentix · BHMS<br>Phạm vi quyền theo từng khu trọ</div></aside>`;
}
function topbar() { return `<header class="topbar"><button class="icon-btn mobile-menu" data-action="menu" aria-label="Mở hoặc đóng điều hướng" aria-expanded="false">${icon('menu')}</button><button class="scope-control" data-action="scope" aria-label="Chọn phạm vi quản trị"><span class="scope-icon">${icon(globalScope ? 'shield' : 'building')}</span><span class="scope-text"><small>${globalScope ? 'PHẠM VI OWNER' : 'KHU TRỌ ĐANG LÀM VIỆC'}</small><strong>${globalScope ? 'Quản trị toàn hệ thống' : 'A · Khu trọ An Bình'}</strong></span>${icon('down')}</button><div class="top-right"><button class="icon-btn" data-action="theme" aria-label="Đổi giao diện sáng hoặc tối">${icon('moon')}</button><span class="avatar">CH</span><span class="account-copy"><strong>Chủ hệ thống</strong>Owner</span></div></header>`; }
function home() {
  return `<div class="eyebrow">Rentix · BHMS</div>${heading('Không gian làm việc',globalScope ? 'Chọn khu trọ để quản lý thành viên và vai trò tại đó.' : 'Khu trọ An Bình · Quản lý thành viên và quyền truy cập.')}<div class="home-layout"><section><div class="section-heading"><h2>Quản trị quyền truy cập</h2>${badge('Sẵn sàng','success','check')}</div><a class="task-row" href="#members" data-go="members"><span class="task-mark">${icon('users')}</span><div><h3>${globalScope ? 'Quản lý người dùng' : 'Quản lý thành viên'}</h3><p class="muted">Xem tài khoản và điều chỉnh quyền truy cập.</p></div>${icon('arrow','arrow')}</a><a class="task-row" href="#roles" data-action="roles"><span class="task-mark">${icon('shield')}</span><div><h3>Quản lý vai trò</h3><p class="muted">Xem quyền của vai trò${globalScope ? ' dùng chung' : ' và tạo vai trò khu trọ'}.</p></div>${icon('arrow','arrow')}</a><div class="availability"><div class="section-heading"><h2>Các chức năng khác</h2></div>${[['Khu trọ & phòng','building'],['Người thuê & hợp đồng','users'],['Điện nước & dịch vụ','meter'],['Hóa đơn & thanh toán','file'],['Tổng quan & báo cáo','grid']].map(([name,glyph]) => `<div class="availability-row"><span style="display:flex;gap:10px;align-items:center">${icon(glyph)}${name}</span><span>Chưa khả dụng</span></div>`).join('')}</div></section><aside><div class="context-note"><h2>Phạm vi quản trị</h2><p class="muted body-copy">${globalScope ? 'Quản trị tài khoản và vai trò dùng chung ở phạm vi toàn hệ thống.' : 'Thay đổi tại đây chỉ áp dụng cho khu trọ An Bình.'}</p><p class="muted body-copy">${globalScope ? 'Chuyển sang một khu trọ để quản trị quyền tại khu trọ đó.' : 'Dùng bộ chọn ở đầu trang để chuyển khu trọ.'}</p></div><div style="padding:22px 0"><p class="help">Không có số liệu vận hành để hiển thị ở phiên bản hiện tại.</p></div></aside></div>`;
}
function members() {
  const isRoles = listTab === 'roles';
  return `${breadcrumb('')}${heading(globalScope ? 'Người dùng & quyền' : 'Thành viên & quyền',globalScope ? 'Quản trị toàn hệ thống' : 'Quyền truy cập tại khu trọ An Bình',isRoles && !globalScope ? button('Tạo vai trò khu trọ','create-role','primary','plus') : '')}<div class="tabs" role="tablist" aria-label="Quản trị quyền"><button role="tab" id="members-tab" aria-controls="list-panel" aria-selected="${!isRoles}" tabindex="${isRoles ? -1 : 0}" data-action="members">${globalScope ? 'Người dùng' : 'Thành viên'}</button><button role="tab" id="roles-tab" aria-controls="list-panel" aria-selected="${isRoles}" tabindex="${isRoles ? 0 : -1}" data-action="roles">Vai trò</button></div><section id="list-panel" role="tabpanel" aria-labelledby="${isRoles ? 'roles' : 'members'}-tab">${!isRoles ? `<div class="toolbar"><label class="field" for="member-search">Tìm theo tên<span class="search-box">${icon('search')}<input id="member-search" type="search" placeholder="Nhập tên thành viên…" maxlength="100"></span></label><span id="result-count" class="muted help">4 tài khoản trong dữ liệu mẫu</span></div>` : ''}<div class="table-scroll" tabindex="0" role="region" aria-label="${isRoles ? 'Danh sách vai trò' : 'Danh sách thành viên'}"><table><thead><tr><th scope="col">${isRoles ? 'Vai trò' : globalScope ? 'Người dùng' : 'Thành viên'}</th><th scope="col">Trạng thái</th>${isRoles ? '<th scope="col">Quyền</th>' : ''}<th scope="col" class="last">Thao tác</th></tr></thead><tbody id="list-rows">${isRoles ? roles.map(r => `<tr><td><div class="table-person"><div><strong>${r.name}</strong><small>${r.kind}</small></div></div></td><td>${badge('Hoạt động','success','check')}</td><td>${r.count}</td><td class="last">${button('Xem vai trò','view-role','link','arrow',`aria-label="Xem vai trò ${r.name}"`)}</td></tr>`).join('') : peopleRows(people)}</tbody></table></div><div id="no-results" hidden></div><footer class="table-footer"><span id="records">${isRoles ? 3 : 4} bản ghi · Trang 1</span><div class="pagination"><button aria-label="Trang trước" disabled>${icon('left')}</button><button class="number-page" aria-current="page">1</button><button aria-label="Trang sau" disabled>${icon('chevron')}</button></div></footer></section>`;
}
function peopleRows(rows) { return rows.map(p => `<tr><td><div class="table-person"><span class="avatar">${p.initials}</span><div><strong>${p.name}</strong><small>${globalScope ? 'Tài khoản' : 'Thành viên khu trọ'}</small></div></div></td><td>${badge(p.active ? 'Hoạt động' : 'Ngưng hoạt động',p.active ? 'success' : '',p.active ? 'check' : '')}</td><td class="last">${button('Xem quyền','view-member','link','arrow',`data-person="${people.indexOf(p)}" aria-label="Xem quyền của ${p.name}"`)}</td></tr>`).join(''); }
function permissionGroups(isRole) {
  const selected = isRole ? roleKeys : grants;
  return groups.map((g, i) => {
    const count = g.rows.filter(([key]) => selected.has(key) || (!isRole && baseline.includes(key))).length;
    return `<details class="permission-group" ${i === 0 ? 'open' : ''}><summary>${icon('chevron','caret')}<span>${g.name}</span>${badge(`${count}/${g.rows.length}`)}</summary>${g.rows.map(([key, label]) => {
      const inherited = !isRole && baseline.includes(key);
      return `<div class="permission-row"><input type="checkbox" id="permission-${key}" data-key="${key}" ${inherited || selected.has(key) ? 'checked' : ''} ${inherited ? 'disabled' : ''}><label for="permission-${key}"><strong>${label}</strong><small>${key}</small></label>${inherited ? `<span class="source">${icon('lock')} Từ vai trò</span>` : ''}</div>`;
    }).join('')}</details>`;
  }).join('');
}
function summary(isRole) {
  return `<aside class="summary-panel"><h2>Quyền sau khi lưu</h2><div class="summary-number" id="effective-count">${isRole ? roleKeys.size : baseline.length + grants.size}</div><p class="help">quyền hiệu lực tại khu trọ này</p><div class="summary-lines"><div><span>${isRole ? 'Quyền của vai trò' : 'Từ vai trò Manager'}</span><strong>${isRole ? roleKeys.size : 6}</strong></div>${!isRole ? `<div><span>Quyền bổ sung</span><strong id="extra-count">${grants.size}</strong></div>` : ''}</div><div class="change-note"><strong>${isRole ? 'Phạm vi sử dụng' : 'Thay đổi trong bản nháp'}</strong><p>${icon(isRole ? 'building' : 'plus')}<span>${isRole ? 'Chỉ áp dụng cho khu trọ An Bình.' : 'Thêm quyền quản lý người thuê.'}</span></p></div></aside>`;
}
function member() {
  if(globalScope) return `${breadcrumb('Quyền người dùng')}${heading(person.name,'Quản trị tài khoản · Phạm vi toàn hệ thống',badge('Bản mẫu chỉ đọc','info','lock'))}<div class="notice">${icon('info')}<div><strong>Quyền theo từng khu trọ</strong><p>Chỉnh sửa tài khoản toàn hệ thống nằm ngoài phạm vi tương tác của bản mẫu này.</p></div></div><div class="section-heading"><h2>Phân công khu trọ</h2></div><div class="table-scroll"><table><thead><tr><th scope="col">Khu trọ</th><th scope="col">Vai trò</th><th scope="col">Quyền bổ sung</th></tr></thead><tbody><tr><td>A · Khu trọ An Bình</td><td>Manager</td><td>0</td></tr><tr><td>B · Khu trọ Bình Minh</td><td>Manager</td><td>0</td></tr></tbody></table></div><div style="margin-top:24px">${button('Quay lại','back','subtle')}</div>`;
  return `${breadcrumb('Quyền thành viên')}${heading(person.name,'Thành viên · Khu trọ An Bình',badge('Quyền theo khu trọ','info','shield'))}<div id="editor-notice"></div><div class="detail-grid"><div class="editor-main"><section class="section first"><div class="section-intro"><div><h2>Vai trò khu trọ</h2><p>Một vai trò hoạt động cho mỗi thành viên tại mỗi khu trọ.</p></div></div><div class="role-row"><label class="field" for="member-role">Vai trò được gán<select id="member-role"><option>${draftRole}</option></select></label>${badge('Vai trò dùng chung')}</div><details class="inherited"><summary>${icon('lock')}6 quyền được kế thừa<span class="end">Xem quyền từ vai trò ${icon('down')}</span></summary><ul>${baseline.map(k => `<li>${escapeText(groups.flatMap(g => g.rows).find(r => r[0] === k)?.[1] || k)}</li>`).join('')}</ul></details></section><section class="section"><div class="section-intro"><div><h2>Quyền bổ sung</h2><p>Chỉ chọn quyền ngoài các quyền đã có từ vai trò.</p></div></div>${permissionGroups(false)}</section></div>${summary(false)}</div>${editorFooter()}<section class="danger-zone"><div><h3>Gỡ quyền truy cập khu trọ</h3><p>Tài khoản vẫn được giữ trong hệ thống.</p></div>${button('Gỡ thành viên','remove','danger')}</section>`;
}
function role() {
  return `${breadcrumb(viewingRole ? 'Chi tiết vai trò' : 'Tạo vai trò')}${heading(viewingRole ? 'Chi tiết vai trò' : 'Tạo vai trò khu trọ',viewingRole ? 'Bản mẫu chỉ đọc · Vai trò dùng chung được sửa ở phạm vi toàn hệ thống.' : 'Vai trò này chỉ được sử dụng tại khu trọ An Bình.')}<div id="editor-notice"></div><div class="detail-grid"><div class="editor-main"><section class="section first"><label class="field" for="role-name">Tên vai trò<input id="role-name" value="${escapeText(roleName)}" ${viewingRole ? 'readonly' : ''} maxlength="128" placeholder="Ví dụ: Quản lý vận hành" aria-describedby="role-name-help role-name-error"><span class="help" id="role-name-help">Tối đa 128 ký tự. Tên không thể đổi sau khi tạo.</span><span id="role-name-error" class="error-text"></span></label></section><section class="section"><div class="section-intro"><div><h2>Quyền của vai trò</h2><p>${viewingRole ? 'Xem các quyền hiện có của vai trò.' : 'Chọn các quyền cần thiết cho công việc.'}</p></div></div><fieldset style="border:0;padding:0;margin:0;min-width:0" ${viewingRole ? 'disabled' : ''}>${permissionGroups(true)}</fieldset></section></div>${summary(true)}</div>${editorFooter(true)}`;
}
function editorFooter(isRole = false) { return `<footer class="editor-footer"><span class="draft-label" id="draft-label"><span class="draft-dot"></span>${isRole ? 'Vai trò mới' : dirty ? 'Có thay đổi chưa lưu' : 'Đã lưu thay đổi'}</span><div class="actions">${button('Quay lại','back','subtle')}${button(isRole ? 'Tạo vai trò' : 'Lưu thay đổi','save','primary','check')}</div></footer>`; }
function states() {
  return `${breadcrumb('Trạng thái giao diện')}${heading('Rõ ràng trong mọi trạng thái.','Ví dụ trạng thái · dữ liệu mô phỏng')}<div class="state-grid"><section class="state-sample"><h2>Không có kết quả tìm kiếm</h2><div class="empty">${icon('search')}<h3>Không tìm thấy thành viên</h3><p>Thử tên khác hoặc xóa nội dung tìm kiếm.</p>${button('Xóa tìm kiếm','members','subtle')}</div></section><section class="state-sample"><h2>Đang tải danh sách</h2><div aria-busy="true" aria-label="Đang tải thành viên"><p class="help" role="status">Đang tải thành viên…</p>${[1,2,3].map(() => '<div class="skeleton-row"><div class="skeleton-line"></div><div class="skeleton-line"></div></div>').join('')}</div></section><section class="state-sample"><h2>Xung đột khi lưu</h2><div class="notice warning" role="alert">${icon('alert')}<div><strong>Dữ liệu đã thay đổi</strong><p>Bản nháp vẫn được giữ. Tải lại sẽ thay thế bản nháp của bạn.</p>${button('Tải lại dữ liệu','conflict-reload')}</div></div></section><section class="state-sample"><h2>Lưu thành công</h2><div class="notice success" role="status">${icon('check')}<div><strong>Đã lưu thay đổi</strong><p>Quyền truy cập đã được cập nhật.</p></div></div><div class="notice error" role="alert">${icon('alert')}<div><strong>Không thể tải thành viên</strong><p>Kiểm tra kết nối rồi thử lại.</p>${button('Thử lại','retry')}</div></div></section><section class="state-sample"><h2>Không có quyền / quyền được bảo vệ</h2><div class="notice">${icon('lock')}<div><strong>Bạn không có quyền quản lý thành viên</strong><p>Liên hệ người quản trị khu trọ.</p></div></div>${button('Lưu thay đổi','','primary','', 'disabled aria-disabled="true"')}<p class="help" style="margin-top:10px">Quyền từ vai trò vẫn hiển thị, nhưng không thể bỏ chọn.</p></section><section class="state-sample"><h2>Trạng thái nút & xác nhận</h2><div class="state-buttons" style="margin-top:0;border:0;padding:0">${button('Đang lưu…','','primary','', 'disabled aria-busy="true"')}${button('Gỡ thành viên','remove','danger')}${button('Mô phỏng lỗi nhập liệu','validation','subtle')}</div><p class="help" style="margin-top:15px">Tab để xem focus. Hover và nhấn để xem phản hồi điều khiển.</p></section></div>`;
}
function dialogs() {
  return `<dialog class="modal" id="remove-dialog" aria-labelledby="remove-title" aria-describedby="remove-description"><div class="modal-content"><div class="eyebrow">Thay đổi quyền truy cập</div><h2 id="remove-title">Gỡ thành viên khỏi khu trọ?</h2><p id="remove-description">${person.name} sẽ mất quyền truy cập khu trọ An Bình. Tài khoản và quyền tại khu trọ khác vẫn được giữ.</p><div class="warning-box">Thay đổi có thể yêu cầu thành viên đăng nhập lại.</div></div><div class="modal-footer">${button('Giữ thành viên','cancel-dialog','subtle')}${button('Gỡ khỏi khu trọ','confirm-remove','primary destructive')}</div></dialog><dialog class="modal" id="discard-dialog" aria-labelledby="discard-title"><div class="modal-content"><h2 id="discard-title">Bỏ thay đổi chưa lưu?</h2><p>Bản nháp hiện tại sẽ bị bỏ. Bạn có thể tiếp tục chỉnh sửa trước khi rời trang.</p></div><div class="modal-footer">${button('Tiếp tục chỉnh sửa','cancel-dialog','subtle')}${button('Bỏ thay đổi','confirm-discard','danger')}</div></dialog><dialog class="modal scope-dialog" id="scope-dialog" aria-labelledby="scope-title"><div class="modal-content"><h2 id="scope-title">Chọn phạm vi quản trị</h2><p>Dữ liệu mẫu cho tài khoản Owner.</p><div class="scope-options"><button data-action="choose-global"><strong>Quản trị toàn hệ thống</strong><small>Tài khoản và vai trò dùng chung · Chỉ Owner</small></button><button data-action="choose-property"><strong>A · Khu trọ An Bình</strong><small>Thành viên và vai trò của khu trọ</small></button></div></div><div class="modal-footer">${button('Đóng','cancel-dialog','subtle')}</div></dialog>`;
}
function render() {
  root.className = `${direction}${mobile ? ' mobile-frame' : ''}${dark ? ' dark' : ''}`;
  root.innerHTML = `<a class="skip-link" href="#main">Đến nội dung chính</a><div class="shell">${sidebar()}<div class="workspace">${topbar()}<main class="content" id="main" tabindex="-1">${({home,members,member,role,states}[screen] || home)()}</main></div></div>${dialogs()}`;
  if (screen === 'member' && !globalScope) {
    const selector = root.querySelector('#member-role');
    selector.innerHTML = roles.map(r => `<option ${r.name === draftRole ? 'selected' : ''}>${r.name}</option>`).join('');
    const inheritedSummary = root.querySelector('.inherited summary');
    inheritedSummary.innerHTML = `${icon('lock')}${baseline.length} quyền được kế thừa<span class="end">Xem quyền từ vai trò ${icon('down')}</span>`;
    const lines = root.querySelector('.summary-lines');
    lines.firstElementChild.querySelector('span').textContent = `Từ vai trò ${draftRole}`;
    lines.firstElementChild.querySelector('strong').textContent = baseline.length;
  }
  if (screen === 'role' && viewingRole) root.querySelector('[data-action=save]').disabled = true;
  if (screen === 'members' && listTab === 'roles') root.querySelectorAll('[data-action=view-role]').forEach((button, index) => button.dataset.role = String(index));
  document.querySelector('#direction').value = direction;
  document.querySelector('#device').value = mobile ? 'mobile' : 'desktop';
  document.querySelector('#theme').setAttribute('aria-pressed', String(dark));
  document.querySelectorAll('[data-screen]').forEach(b => b.toggleAttribute('aria-current', b.dataset.screen === screen));
  document.querySelector('#rationale').textContent = {
    ledger: 'A · Ocean Ledger: a continuous light canvas, compact task hierarchy and ocean-blue actions. Recommended for daily administration.',
    harbor: 'B · Harbor Console: a deep-ocean navigation rail adds stronger separation. More brand presence, with greater visual weight.',
    coastal: 'C · Coastal Studio: warm surfaces and more space soften the experience. Comfortable for occasional use; fewer rows fit on screen.',
  }[direction];
  const next = new URLSearchParams({screen,direction,device:mobile ? 'mobile' : 'desktop',theme:dark ? 'dark' : 'light'});
  history.replaceState(null, '', `?${next}`);
}
function go(next) { screen = next; render(); }
function toast(text) { root.querySelector('.toast')?.remove(); const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.innerHTML=icon('check')+`<span>${text}</span>`;root.appendChild(t); }
let pendingAction = null;
function guard(action) { if (dirty && ['member','role'].includes(screen)) { pendingAction = action; root.querySelector('#discard-dialog').showModal(); } else action(); }
function showConflict() { const n=root.querySelector('#editor-notice');if(n)n.innerHTML=`<div class="notice warning" role="alert">${icon('alert')}<div><strong>Dữ liệu đã thay đổi</strong><p>Bản nháp vẫn được giữ. Tải lại sẽ thay thế bản nháp của bạn.</p>${button('Tải lại dữ liệu','conflict-reload')}</div></div>`; }
root.addEventListener('click', event => {
  const target=event.target.closest('[data-go],[data-action]');if(!target)return;
  event.preventDefault();
  if(target.dataset.go){guard(()=>go(target.dataset.go));return;}
  const action=target.dataset.action;
  if(action==='menu'){const open=root.classList.toggle('nav-open');target.setAttribute('aria-expanded',String(open));}
  if(action==='scope')root.querySelector('#scope-dialog').showModal();
  if(action==='theme'){dark=!dark;render();}
  if(action==='choose-global'||action==='choose-property'){root.querySelector('#scope-dialog').close();guard(()=>{globalScope=action==='choose-global';listTab='members';go('members');});}
  if(action==='members'||action==='roles'){listTab=action;go('members');root.querySelector(`#${action}-tab`)?.focus();}
  if(action==='create-role'){viewingRole=false;roleName='';roleKeys=new Set(['property.read','tenant.read']);dirty=false;go('role');}
  if(action==='view-role'){viewingRole=true;roleName=roles[Number(target.dataset.role)||0].name;roleKeys=new Set(rolePermissions[roleName]);dirty=false;go('role');root.querySelector('[data-action=save]').disabled=true;root.querySelector('.page-heading p').textContent='Bản mẫu chỉ đọc · Xem quyền và phạm vi của vai trò.';}
  if(action==='view-member'){person=people[Number(target.dataset.person)||0];dirty=!globalScope;go('member');}
  if(action==='back')guard(()=>go('members'));
  if(action==='remove')root.querySelector('#remove-dialog').showModal();
  if(action==='cancel-dialog')target.closest('dialog').close();
  if(action==='confirm-remove'){target.closest('dialog').close();dirty=false;go('members');toast('Đã mô phỏng gỡ thành viên · Không thay đổi tài khoản thật.');}
  if(action==='confirm-discard'){target.closest('dialog').close();dirty=false;if(pendingAction){const next=pendingAction;pendingAction=null;next();}}
  if(action==='conflict-reload')guard(()=>{grants.clear();dirty=false;go('member');toast('Dữ liệu mẫu đã được tải lại.');});
  if(action==='validation'){viewingRole=false;roleName='';go('role');validateRole();}
  if(action==='retry')toast('Mô phỏng kết nối đã được khôi phục.');
  if(action==='save'){
    if(screen==='role'&&!validateRole())return;
    target.disabled=true;target.setAttribute('aria-busy','true');target.textContent='Đang lưu…';
    setTimeout(()=>{dirty=false;target.disabled=false;target.removeAttribute('aria-busy');target.innerHTML=icon('check')+(screen==='role'?'Tạo vai trò':'Lưu thay đổi');const d=root.querySelector('#draft-label');if(d)d.textContent='Đã lưu bản mẫu';toast('Đã lưu bản mẫu · Không thay đổi dữ liệu thật.');},900);
  }
});
function validateRole(){const input=root.querySelector('#role-name');const error=root.querySelector('#role-name-error');if(!roleName.trim()){input.setAttribute('aria-invalid','true');error.textContent='Nhập tên vai trò trước khi tạo.';error.setAttribute('role','alert');input.focus();return false;}input.removeAttribute('aria-invalid');error.textContent='';return true;}
root.addEventListener('input',event=>{
  if(event.target.id==='role-name'){roleName=event.target.value;dirty=true;event.target.removeAttribute('aria-invalid');root.querySelector('#role-name-error').textContent='';}
  if(event.target.id==='member-search'){
    const rows=people.filter(p=>p.name.toLocaleLowerCase('vi').includes(event.target.value.trim().toLocaleLowerCase('vi')));
    root.querySelector('#list-rows').innerHTML=peopleRows(rows);root.querySelector('#result-count').textContent=`${rows.length} kết quả trong dữ liệu mẫu`;
    const empty=root.querySelector('#no-results');empty.hidden=rows.length>0;empty.innerHTML=`<div class="empty">${icon('search')}<h3>Không tìm thấy thành viên</h3><p>Thử tên khác hoặc xóa nội dung tìm kiếm.</p>${button('Xóa tìm kiếm','members','subtle')}</div>`;
  }
});
root.addEventListener('change',event=>{
  if(event.target.id === 'member-role') {
    draftRole = event.target.value;
    baseline = [...rolePermissions[draftRole]];
    grants = new Set([...grants].filter(key => !baseline.includes(key)));
    dirty = true;
    render();
    root.querySelector('#member-role').focus();
  }
  if(event.target.dataset.key){const key=event.target.dataset.key;const set=screen==='role'?roleKeys:grants;if(event.target.checked)set.add(key);else set.delete(key);dirty=true;root.querySelector('#effective-count').textContent=String(screen==='role'?roleKeys.size:baseline.length+grants.size);const extra=root.querySelector('#extra-count');if(extra)extra.textContent=String(grants.size);if(screen==='role')root.querySelector('.summary-lines strong').textContent=roleKeys.size;else root.querySelector('.change-note p span').textContent=`${grants.size} quyền bổ sung được chọn.`;const d=root.querySelector('#draft-label');if(d)d.textContent='Có thay đổi chưa lưu';const group=event.target.closest('details');const selected=group.querySelectorAll('input:checked').length;group.querySelector('summary .badge').textContent=`${selected}/${group.querySelectorAll('input').length}`;}
});
root.addEventListener('keydown',event=>{if(event.target.matches('[role=tab]')&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();listTab=listTab==='roles'?'members':'roles';render();root.querySelector(`#${listTab}-tab`).focus();}});
document.querySelectorAll('[data-screen]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.screen === 'role') viewingRole = false;go(b.dataset.screen);}));
document.querySelector('#direction').addEventListener('change',event=>{direction=event.target.value;render();});
document.querySelector('#device').addEventListener('change',event=>{mobile=event.target.value==='mobile';render();});
document.querySelector('#theme').addEventListener('click',()=>{dark=!dark;render();});
window.showConflict=showConflict;
render();
