const { chromium } = require('../../../apps/node_modules/@playwright/test');
const path = require('path');
const fs = require('fs');
const assert = require('assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({ viewport: { width: 1488, height: 1080 } });
  const errors = [];
  const checks = [];
  const layouts = [];
  page.on('pageerror', e => errors.push(e.message));
  const open = async (screen, extra = '') => {
    await page.goto(`http://127.0.0.1:4317/mockups.html?screen=${screen}${extra}`);
    await page.locator('#prototype h1').waitFor();
  };
  const capture = async name => page.locator('#prototype').screenshot({ path: path.join(__dirname, name) });
  for (const [screen, name] of [['home','01-home.png'],['members','02-members.png'],['member','03-member-access.png'],['role','04-create-role.png'],['states','06-states.png']]) {
    await open(screen);await capture(name);
  }
  await open('member');
  await page.getByRole('button', { name: 'Gỡ thành viên', exact: true }).click();
  await page.getByRole('dialog', { name: 'Gỡ thành viên khỏi khu trọ?' }).waitFor();
  await page.getByRole('dialog', { name: 'Gỡ thành viên khỏi khu trọ?' }).screenshot({ path: path.join(__dirname, '05-remove-confirmation.png') });
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog[open]').count(),0);
  checks.push('Removal confirmation opens and Escape closes it.');
  await open('members');
  await page.getByLabel('Tìm theo tên').fill('no-such-member');
  assert.equal(await page.locator('#list-rows tr').count(),0);
  await page.getByRole('button', {name:'Xóa tìm kiếm'}).click();
  assert.equal(await page.locator('#list-rows tr').count(),4);
  checks.push('Search returns an explicit no-results state; clear restores four sample rows.');
  await page.getByRole('tab',{name:'Vai trò', exact:true}).click();
  await page.getByRole('button',{name:'Tạo vai trò khu trọ', exact:true}).click();
  await page.getByRole('button',{name:'Tạo vai trò', exact:true}).click();
  assert.equal(await page.getByLabel('Tên vai trò').getAttribute('aria-invalid'),'true');
  assert.equal(await page.getByLabel('Tên vai trò').evaluate(el=>el===document.activeElement),true);
  await page.getByLabel('Tên vai trò').fill('Quản lý vận hành');
  await page.getByRole('button',{name:'Tạo vai trò', exact:true}).click();
  await page.getByRole('status').filter({hasText:'Đã lưu bản mẫu'}).waitFor();
  checks.push('Role validation identifies and focuses the invalid name; a valid simulated save announces success.');
  await open('member');
  assert.equal(await page.locator('[data-key="property.read"]').isDisabled(),true);
  await page.locator('[data-key="tenant.manage"]').uncheck();
  assert.equal(await page.locator('#effective-count').innerText(),'6');
  await page.getByRole('button',{name:'Quay lại',exact:true}).click();
  await page.getByRole('dialog',{name:'Bỏ thay đổi chưa lưu?'}).waitFor();
  await page.getByRole('button',{name:'Tiếp tục chỉnh sửa',exact:true}).click();
  checks.push('Inherited permissions remain disabled; changing a grant updates the count; leaving a draft opens discard confirmation.');
  await page.evaluate(()=>window.showConflict());
  await capture('10-conflict.png');
  await page.getByRole('button',{name:'Tải lại dữ liệu',exact:true}).click();
  await page.getByRole('dialog',{name:'Bỏ thay đổi chưa lưu?'}).waitFor();
  checks.push('Conflict retains the draft; explicit reload is guarded.');
  for(const [screen,name] of [['members','07-mobile-members.png'],['member','08-mobile-member.png'],['role','11-mobile-role.png']]) {await open(screen,'&device=mobile');await capture(name);}
  await open('member','&theme=dark');await capture('09-dark.png');
  await open('members','&direction=harbor');await capture('direction-b-harbor.png');
  await open('members','&direction=coastal');await capture('direction-c-coastal.png');
  for(const width of [320,375,768,1024,1440]) {
    await page.setViewportSize({width,height:960});
    for(const screen of ['home','members','member','role','states']) {
      await open(screen);
      const layout=await page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,appWidth:document.querySelector('#prototype').scrollWidth,appClient:document.querySelector('#prototype').clientWidth}));
      assert.ok(layout.documentWidth<=width+1,`${screen} document overflows at ${width}: ${JSON.stringify(layout)}`);
      assert.ok(layout.appWidth<=layout.appClient+1,`${screen} app overflows at ${width}: ${JSON.stringify(layout)}`);
      layouts.push({screen,...layout});
    }
  }
  checks.push('All five screens fit 320, 375, 768, 1024 and 1440px without page or app horizontal overflow.');
  await page.emulateMedia({reducedMotion:'reduce'});
  await open('member');
  const duration = await page.locator('.caret').first().evaluate(el=>getComputedStyle(el).transitionDuration);
  assert.equal(duration,'0s');
  checks.push('Reduced-motion removes accordion-icon transitions.');
  assert.equal(errors.length,0);
  fs.writeFileSync(path.join(__dirname,'mockup-verification.json'),JSON.stringify({date:'2026-10-06',scope:'isolated HTML review prototype; no production or live-backend verification',checks,layouts,errors},null,2));
  await browser.close();
  console.log(JSON.stringify({checks,errors},null,2));
})().catch(error=>{console.error(error);process.exit(1);});
