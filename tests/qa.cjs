// MathQuest automated QA: plays through every screen on 3 phone sizes and fails on any error.
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SIZES = [[360, 740, 'small Android'], [390, 844, 'iPhone'], [412, 915, 'large Android']];
(async () => {
  const b = await chromium.launch(); const problems = [];
  for (const [w, h, name] of SIZES) {
    const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const fail = m => problems.push(`[${name}] ${m}`);
    p.on('pageerror', e => fail('JS error: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) fail('console: ' + m.text()); });
    const nextQ = async k => { try { await p.waitForFunction(n => !document.querySelector('.pill') || !document.querySelector('.pill').textContent.startsWith(n + '/'), k + 1, { timeout: 8000 }); }
      catch (e) { throw new Error(`Challenge Dad stuck at question ${k + 1}: ` + (await p.innerText('#app')).slice(0, 200).replace(/\s+/g, ' ')); } };
    const overflow = async where => { const o = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); if (o) fail('screen wider than phone on ' + where); };
    await p.goto(URL);
    await p.fill('#nm', 'Tester'); await p.click('#go'); await overflow('home');
    // Daily Mix: answer, use trick, retry and skip paths
    await p.click('#daily');
    for (let k = 0; k < 60; k++) {
      if (await p.$('#hm')) break;
      const o = await p.$$('.opt'); if (!o.length) { await p.waitForTimeout(200); continue; }
      const t = await Promise.all(o.map(x => x.innerText()));
      if (new Set(t).size !== 4) fail('maths options not 4 unique: ' + t.join('|'));
      await o[k % 4].click(); await p.waitForTimeout(200);
      if (await p.$('#skip')) { if (k % 3 === 0) await p.click('#tb'); await overflow('explanation'); await p.click(k % 2 ? '#again' : '#skip'); }
      else await p.waitForTimeout(1150);
    }
    if (!await p.$('#hm')) fail('Daily Mix never finished');
    await overflow('results'); while (await p.$('.overlay #ok')) await p.click('.overlay #ok');
    await p.click('#hm');
    // Tables, sums, shop, challenge dad
    await p.click('[data-go=tables]'); await p.click('[data-n="7"]'); await p.locator('.opt:not([disabled])').nth(0).click(); await p.waitForTimeout(300); await p.click('#bk');
    // regression: leaving a quiz right after answering must not pull you back into it
    for (let k = 0; k < 4; k++) {
      await p.click('[data-go=sums]'); await p.locator('.opt:not([disabled])').nth(k).click(); await p.click('#bk');
      await p.waitForTimeout(1500); if (!await p.$('#daily')) fail('old quiz reappeared after leaving it with ✕');
    }
    await p.click('[data-go=shop]'); await overflow('shop'); await p.click('#op'); await p.locator('.opt:not([disabled])').nth(0).click(); await p.waitForTimeout(300); await p.click('#bk');
    for (const lvl of ['same', 'hard']) {
      await p.click('[data-go=dad]'); await p.click(`[data-dl=${lvl}]`); await p.click('#st');
      const qText = async () => (await p.$('.q')) ? p.innerText('.q') : p.innerText('.story');
      const her = [], dad = [];
      for (let k = 0; k < 8; k++) { her.push(await qText()); await p.locator('.opt:not([disabled])').nth(0).click(); await nextQ(k); }
      await p.click('#dg'); for (let k = 0; k < 8; k++) { dad.push(await qText()); await p.locator('.opt:not([disabled])').nth(1).click(); await nextQ(k); }
      const same = her.filter((q, k) => q === dad[k]).length; if (same > 1) fail(`Dad got ${same}/8 identical questions (${lvl})`);
      if (!await p.$('#re')) fail('Challenge Dad result missing'); while (await p.$('.overlay #ok')) await p.click('.overlay #ok');
      if ((await p.$$('.rv')).length !== 8) fail('her answer review should list 8 questions');
      await p.click('[data-rv=dad]'); if ((await p.$$('.rv')).length !== 8) fail('Dad answer review should list 8 questions');
      await overflow('dad review'); await p.click('#hm');
    }
    // Word Power: learn 3 words with sentences, quiz, rehearse, studio, word bank
    await p.click('[data-go=words]'); await overflow('word power'); await p.click('#tw');
    for (let k = 0; k < 3; k++) {
      const word = await p.innerText('.cc h2');
      await p.fill('#sn', 'nice day'); await p.click('#ck');
      if (!/needs the word/.test(await p.innerText('#fb'))) fail('coach did not flag a sentence missing the word');
      await p.fill('#sn', `My best friend was ${word} when our team played the final match at school.`); await p.click('#ck');
      if (!/You used/.test(await p.innerText('#fb'))) fail('coach did not recognise the word "' + word + '"');
      await overflow('sentence feedback'); await p.click('#nx');
    }
    for (let k = 0; k < 3; k++) { await p.locator('.gopt:not([disabled])').nth(0).click(); await p.waitForTimeout(150); await p.click('#nx'); }
    if (!await p.$('#wp')) fail('word quiz did not finish'); while (await p.$('.overlay #ok')) await p.click('.overlay #ok'); await p.click('#wp');
    await p.click('#rh');
    for (let k = 0; k < 20; k++) {
      if (await p.$('#wp')) break;
      if (await p.$('#ty')) { await p.fill('#ty', 'zzz'); await p.click('#go2'); } else await p.locator('.gopt:not([disabled])').nth(0).click();
      await p.waitForTimeout(150); await overflow('rehearse'); await p.click('#nx');
    }
    if (!await p.$('#wp')) fail('rehearsal did not finish'); while (await p.$('.overlay #ok')) await p.click('.overlay #ok'); await p.click('#wp');
    await p.click('#ss'); const sw = await p.innerText('.cc h2'); await p.fill('#sn', `I felt ${sw} after the long day at school.`); await p.click('#ck');
    if (!await p.$('#fb .step')) fail('studio gave no feedback'); await p.click('#bk');
    await p.click('#wb'); const bank = await p.$$('[data-w]'); if (bank.length !== 3) fail('word bank should hold 3 words, has ' + bank.length);
    await bank[0].click(); if (!/Your sentences/.test(await p.innerText('.overlay'))) fail('word bank does not show her sentences'); await p.click('.overlay #ok');
    await p.click('#bk'); await p.click('#bk');
    // World Explorer: every mode
    for (const m of ['flag', 'capital', 'border', 'money', 'size', 'famous', 'india', 'mix']) {
      await p.click('[data-go=world]'); await p.click(`[data-m=${m}]`);
      for (let k = 0; k < 10; k++) {
        const o = await p.$$('.gopt'); const t = await Promise.all(o.map(x => x.innerText()));
        const expect = t.length === 2 ? 2 : 4;
        if (new Set(t).size !== t.length || t.length !== expect) fail(`${m} options wrong: ${t.join('|')}`);
        if (m !== 'size' && m !== 'mix' && t.length !== 4) fail(`${m} should have 4 options`);
        await o[k % t.length].click(); await p.waitForTimeout(120);
        if (!await p.$('.cc')) fail(`${m}: no learning card after answer`);
        await overflow('world ' + m); await p.click('#nx');
      }
      while (await p.$('.overlay #ok')) await p.click('.overlay #ok'); await p.click('#hm');
    }
    await p.click('[data-go=world]'); await p.click('#pp');
    for (const f of ['Asia', 'Africa', 'Europe', 'North America', 'South America', 'Oceania', 'India', 'All']) await p.click(`[data-f="${f}"]`);
    const flags = await p.$$('[data-c]'); if (flags.length < 40) fail('passport shows too few countries');
    await flags[0].click(); await p.click('.overlay #ok'); await p.click('#bk'); await p.click('#bk');
    // Cards, rewards, settings, parent view
    await p.click('[data-go=cards]'); await overflow('cards'); await p.click('#bk');
    await p.click('[data-go=rewards]'); await overflow('rewards'); await p.click('#bk');
    await p.click('#me'); for (const t of ['ocean', 'sunset', 'neon', 'galaxy']) await p.click(`[data-t=${t}]`); await p.click('#bk');
    await p.click('#parent'); for (const k of '0000') await p.click(`[data-k="${k}"]`);
    if (!/Wrong PIN/.test(await p.innerText('#err'))) fail('wrong PIN accepted');
    for (const k of '1234') await p.click(`[data-k="${k}"]`); await overflow('parent view');
    if (!await p.$('.hm')) fail('heatmap missing');
    if (!/Her latest sentences[\s\S]*final match/.test(await p.innerText('#app'))) fail('parent view does not show her sentences');
    // data survives a reload
    await p.reload(); const hi = await p.innerText('.top'); if (!/Tester/.test(hi)) fail('progress not saved after reload');
    await p.close();
  }
  // in-app updater: simulate the Android app and a newer release on GitHub
  {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.on('pageerror', e => problems.push('[updater] JS error: ' + e.message));
    await p.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
    let ver = '9.9.9';
    await p.route('https://api.github.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ name: 'MathQuest v' + ver, body: 'Test notes', assets: [{ name: 'MathQuest.apk', browser_download_url: 'https://github.com/x/MathQuest.apk' }] }) }));
    await p.goto(URL); await p.fill('#nm', 'U'); await p.click('#go');
    await p.waitForSelector('#updgo', { timeout: 5000 }).catch(() => problems.push('[updater] no update banner for a newer version'));
    if (await p.$('#updgo') && await p.getAttribute('#updgo', 'href') !== 'https://github.com/x/MathQuest.apk') problems.push('[updater] wrong download link');
    if (await p.$('#updlater')) { await p.click('#updlater'); if (await p.$('#updgo')) problems.push('[updater] Later did not hide banner'); }
    ver = '0.0.1'; await p.click('#me'); await p.click('#cu'); await p.waitForTimeout(500);
    if (!/latest version/.test(await p.innerText('#uc'))) problems.push('[updater] older release should say up to date');
    ver = '9.9.9'; await p.click('#cu'); await p.waitForTimeout(500);
    if (!await p.$('#uc #updgo')) problems.push('[updater] manual check did not offer update');
    await p.close();
  }
  await b.close();
  if (problems.length) { console.error('QA FAILED:\n' + problems.join('\n')); process.exit(1); }
  console.log('QA PASSED on ' + SIZES.map(s => s[2]).join(', '));
})().catch(e => { console.error('QA CRASHED: ' + e.message); process.exit(1); });
