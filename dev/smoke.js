// Drives the real app against the mock server and saves screenshots. Usage: npm run smoke -- <output folder>
// Set TIMBERLINE_BIN to test an installed copy instead of the source.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import electron from 'electron';
import { _electron } from 'playwright-core';
import { startMock } from './mock-server.js';

const out = process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'timberline-shots-'));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'timberline-profile-'));
const mock = await startMock({ port: 0 });
/** A PNG that is orange on the left and blue on the right, so a screenshot proves which picture is showing. */
function testPhoto(width, height) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), size = Buffer.alloc(4), crc = Buffer.alloc(4);
    size.writeUInt32BE(data.length);
    crc.writeUInt32BE(zlib.crc32(body));
    return Buffer.concat([size, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.from([0, ...Array.from({ length: width }, (_, x) => (x < width / 2 ? [240, 130, 30] : [30, 90, 240])).flat()]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(height).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
}
const launch = () => _electron.launch({ executablePath: process.env.TIMBERLINE_BIN ?? electron, args: [...(process.env.TIMBERLINE_BIN ? [] : ['.']), '--use-mock-keychain'], env: { ...process.env, TIMBERLINE_PROFILE: profile } });
let app = await launch();
const problems = [];
try {
  const page = await app.firstWindow();
  page.on('console', m => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', e => problems.push(e.message));
  page.on('crash', () => console.log('RENDERER CRASHED'));
  page.setDefaultTimeout(10_000);
  const shot = name => page.screenshot({ path: path.join(out, `${name}.png`) });
  const bubble = text => page.locator('.bubble', { hasText: text });

  await page.locator('.card').waitFor();
  await shot('1-login');
  await page.getByLabel('Server address').fill(`127.0.0.1:${mock.port}`);
  await page.getByLabel('Server password').fill('wrong');
  await page.getByRole('button', { name: 'Connect' }).click();
  await page.getByText('Wrong server password.').waitFor();
  await page.getByLabel('Server password').fill('demo');
  await page.getByRole('button', { name: 'Connect' }).click();

  await bubble('see you friday').waitFor();
  await page.locator('img.media').waitFor();
  await page.waitForTimeout(600);
  await shot('2-conversation');
  assert.equal(await page.locator('.badges').count(), 2, 'reactions');

  const selected = page.locator('.sidebar .selected');
  const first = await selected.innerText();
  await page.keyboard.press('Control+BracketRight');
  await page.waitForFunction(text => document.querySelector('.sidebar .selected')?.innerText !== text, first);
  await page.keyboard.press('Control+BracketLeft');
  await bubble('see you friday').waitFor();
  assert.equal(await selected.innerText(), first, 'Ctrl+[ goes back up');
  await page.keyboard.press('Control+l');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Search conversations', 'Ctrl+L');
  await page.keyboard.press('Control+t');
  await page.locator('header.compose-to').waitFor();
  await page.keyboard.press('Control+BracketRight');
  await bubble('see you friday').waitFor();

  const input = page.getByLabel('Message', { exact: true });
  await input.fill('grabbing gas then heading up');
  await input.press('Enter');
  await page.locator('.messages .typing').waitFor();
  await shot('3-typing');
  await bubble('sounds good to me').waitFor();
  assert.equal(await bubble('grabbing gas then heading up').count(), 1, 'sent message must not be duplicated');

  await input.fill('fail please');
  await input.press('Enter');
  await page.getByText('Not Delivered').waitFor();
  await page.getByRole('button', { name: 'Not delivered' }).click();
  await page.getByRole('menuitem', { name: 'Try Again' }).waitFor();
  await page.keyboard.press('Escape');

  const act = async (text, name) => { await bubble(text).last().click({ button: 'right' }); await page.getByRole('menuitem', { name, exact: true }).click(); };
  await act('grabbing gas then heading up', 'Edit');
  await input.fill('grabbing snacks then heading up');
  await input.press('Enter');
  await bubble('grabbing snacks then heading up').waitFor();
  await page.getByText('Edited', { exact: true }).waitFor();
  // Stubbed, so running this never touches the real clipboard.
  await app.evaluate(({ clipboard }) => { clipboard.writeText = text => { globalThis.copied = text; }; });
  await act('sounds good to me', 'Copy');
  await page.waitForTimeout(200);
  assert.equal(await app.evaluate(() => globalThis.copied), 'sounds good to me');
  await act('sounds good to me', 'Reply');
  await input.fill('oops wrong chat');
  await input.press('Enter');
  await page.locator('.row', { hasText: 'oops wrong chat' }).locator('.quoted').waitFor();
  assert.ok(mock.log.some(r => r.route === 'POST message/text' && r.body.selectedMessageGuid), 'reply target');
  await page.locator('.row.pending').waitFor({ state: 'detached' });
  await act('oops wrong chat', 'Undo Send');
  await page.getByText('You unsent a message').first().waitFor();
  await page.waitForTimeout(3500); // let the mock's second auto-reply land

  const before = await page.locator('.row').count();
  await page.locator('.transcript').evaluate(el => { el.scrollTop = 0; });
  await page.waitForFunction(n => document.querySelectorAll('.row').length > n, before);
  await bubble(/^Earlier message 1$/).waitFor();

  await page.locator('.transcript').evaluate(el => { el.scrollTop = el.scrollHeight; });
  await bubble('sounds good to me').last().click({ button: 'right' });
  await page.locator('.menu').waitFor();
  await shot('4-menu');
  await page.getByRole('button', { name: 'Love', exact: true }).click();
  await page.locator('.row', { hasText: 'sounds good to me' }).last().locator('.badge.mine').waitFor();

  await page.locator('input[type=file]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('snow') });
  await page.getByRole('button', { name: 'Send' }).click();
  await page.locator('.file', { hasText: 'notes.txt' }).waitFor();
  assert.equal(await page.locator('.file').count(), 1, 'sent file must not be duplicated');

  await page.locator('.chat', { hasText: 'Ski Crew' }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Pin' }).click();
  await page.locator('.pin').click();
  await bubble('who has the extra goggles').waitFor();
  await page.waitForTimeout(300);
  await shot('5-group');

  mock.incoming([...mock.chats.keys()][2], 'snow day??');
  await page.locator('.chat', { hasText: 'snow day??' }).locator('.dot:not(.off)').waitFor();
  await page.locator('.chat', { hasText: '555-0188' }).click();
  await page.locator('.row.green', { hasText: 'Thanks!' }).waitFor();
  await shot('6-sms');

  await page.getByRole('button', { name: 'New message' }).click();
  await page.getByLabel('To', { exact: true }).fill('pri');
  await page.locator('.suggestions button').first().waitFor();
  await shot('7-new');
  await page.locator('.suggestions button').first().click();
  await input.fill('wanna come skiing?');
  await input.press('Enter');
  await page.locator('.row.mine', { hasText: 'wanna come skiing?' }).waitFor();

  // Messages that arrive while disconnected must show up after reconnecting.
  await page.locator('.chat', { hasText: 'Maya' }).click();
  mock.io.disconnectSockets(true);
  mock.silently([...mock.chats.keys()][0], 'sent while you were offline');
  await bubble('sent while you were offline').waitFor({ timeout: 20_000 });

  // Turning the Private API on or off must be noticed without signing in again.
  for (const [on, count] of [[false, 0], [true, 1]]) {
    mock.setPrivateApi(on);
    await page.evaluate(() => dispatchEvent(new Event('focus')));
    await page.waitForTimeout(500);
    await bubble('sent while you were offline').click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Copy', exact: true }).waitFor();
    assert.equal(await page.getByRole('menuitem', { name: 'Reply', exact: true }).count(), count, `Reply shown with Private API ${on ? 'on' : 'off'}`);
    await page.keyboard.press('Escape');
  }

  // Looks: a person's own look must not leak into other conversations, and the whole-app look must not override it.
  const pane = page.locator('.pane');
  const style = () => pane.getAttribute('data-style');
  const panel = page.locator('.panel');
  const openLook = async () => { await page.locator('.who').click(); await page.getByRole('menuitem', { name: 'Change Look…' }).click(); await panel.waitFor(); };
  await page.locator('.transcript').evaluate(el => { el.scrollTop = el.scrollHeight; });
  // Opens the folder holding a tile: search for it, then clear the search, which lands on the folders.
  const reveal = async (which, name) => { const search = panel.getByLabel(`Search ${which}`); await search.fill(name); await search.fill(''); };
  const openFolder = async (which, group) => {
    const back = panel.getByRole('group', { name: `${which} folder`, exact: true }).getByRole('button', { name: 'Folders' });
    if (await back.isVisible()) await back.click();
    await panel.getByRole('group', { name: `${which} folders` }).getByTitle(group, { exact: true }).click();
  };
  await openLook();
  for (const [name, background] of [['Frost', 'Glacier'], ['Northern Lights', 'Aurora'], ['Campfire', 'Embers'], ['Postcard', 'Alpenglow'], ['Neon', 'Midnight'], ['Trail Radio', 'Deep Pines']]) {
    await panel.getByLabel('Search backgrounds').fill(background);
    await panel.getByRole('group', { name: 'Background' }).getByTitle(background, { exact: true }).click();
    await panel.getByLabel('Search backgrounds').fill('');
    await panel.getByRole('group', { name: 'Message style' }).getByTitle(name, { exact: true }).click();
    await page.waitForTimeout(700);
    await shot(`look-${name.toLowerCase().replace(' ', '-')}`);
  }
  assert.equal(await style(), 'radio');
  await panel.getByLabel('Choose a photo').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: testPhoto(3200, 1800) });
  await panel.getByTitle('Your photo 1', { exact: true }).waitFor();
  assert.equal(await panel.getByTitle('Your photo 1', { exact: true }).getAttribute('aria-pressed'), 'true');
  assert.equal(await panel.getByLabel('Darken background').inputValue(), '30');
  await panel.getByRole('group', { name: 'Message style' }).getByTitle('Postcard').click();
  await page.waitForTimeout(700);
  await shot('look-own-photo');
  const [left, right] = await page.evaluate(() => {
    const still = document.getElementById('still'), ctx = still.getContext('2d');
    return [0.35, 0.95].map(x => [...ctx.getImageData(still.width * x, still.height * 0.5, 1, 1).data]);
  });
  assert.ok(left[0] > left[2] + 60 && right[2] > right[0] + 60, `your own photo must be on screen, got ${left} and ${right}`);
  await panel.getByRole('button', { name: 'Whole app', exact: true }).click();
  assert.equal(await page.locator('body').getAttribute('data-theme'), 'timberline');
  const themes = panel.getByRole('group', { name: 'App theme' });
  for (const name of ['Cute', 'Hacker', 'Vaporwave', 'Cozy Cabin', 'Deep Sea', 'Daylight']) {
    await panel.getByLabel('Search themes').fill(name);
    await themes.getByTitle(name, { exact: true }).click();
    await page.waitForTimeout(700);
    await shot(`theme-${name.toLowerCase().replace(' ', '-')}-panel`);
    await panel.getByRole('button', { name: 'Done' }).click();
    await page.locator('.pin').click();
    await page.waitForTimeout(700);
    await shot(`theme-${name.toLowerCase().replace(' ', '-')}`);
    if (['Cute', 'Hacker'].includes(name)) {
      await input.fill('looking good');
      await bubble('on it').last().click({ button: 'right' });
      await page.locator('.menu').waitFor();
      await shot(`theme-${name.toLowerCase()}-menu`);
      await page.keyboard.press('Escape');
      await input.fill('');
    }
    await page.locator('.chat', { hasText: 'Maya' }).click();
    assert.equal(await style(), 'postcard', 'a new theme must not replace a person\'s own look');
    await page.getByRole('button', { name: 'Settings' }).click();
  }
  assert.equal(await page.locator('body').getAttribute('data-theme'), 'daylight');

  // Narrowing the list, then a look at every theme.
  const tiles = () => themes.locator('.tile:visible').count();
  await panel.getByLabel('Search themes').fill('');
  await openFolder('App theme', 'Space');
  assert.equal(await tiles(), 6);
  await page.waitForTimeout(500);
  await shot('folder-space');
  await panel.getByRole('group', { name: 'App theme folder', exact: true }).getByRole('button', { name: 'Folders' }).click();
  await page.waitForTimeout(500);
  await shot('folders');
  await panel.getByLabel('Search themes').fill('dragon');
  assert.equal(await tiles(), 1);
  await panel.getByLabel('Search themes').fill('');
  await panel.getByRole('button', { name: 'Done' }).click();
  await page.locator('.pin').click();
  await page.getByRole('button', { name: 'Settings' }).click();
  fs.mkdirSync(path.join(out, 'all'), { recursive: true });
  let seen = 0;
  for (const group of ['Nature', 'Space', 'Cute', 'Cozy', 'Retro', 'Dark', 'Holidays']) for (const id of await themes.locator('.tile').evaluateAll((all, g) => all.map(t => t.dataset.id), group)) {
    await openFolder('App theme', group);
    if (!(await themes.locator(`[data-id="${id}"]`).isVisible())) continue;
    seen++;
    await themes.locator(`[data-id="${id}"]`).click();
    await page.waitForTimeout(550);
    assert.equal(await page.locator('body').getAttribute('data-theme'), id);
    await page.screenshot({ path: path.join(out, 'all', `${id}.png`) });
  }
  assert.equal(seen, 58, 'every theme sits in a folder');
  await panel.getByRole('button', { name: 'Done' }).click();
  await page.locator('.chat', { hasText: 'Maya' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await panel.getByLabel('Search themes').fill('Timberline');

  await themes.getByTitle('Timberline', { exact: true }).click();
  assert.equal(await style(), 'imessage', 'Whole app previews the shared look');
  await panel.getByRole('group', { name: 'Message style' }).getByTitle('Campfire').click();
  await page.waitForTimeout(400);
  await shot('look-everyone');
  await panel.getByRole('button', { name: 'Done' }).click();
  assert.equal(await style(), 'postcard', 'own look wins');
  await page.locator('.pin').click();
  assert.equal(await style(), 'campfire', 'other conversations use the shared look');
  await page.waitForTimeout(700);
  await shot('look-group');
  await page.locator('.chat', { hasText: 'Maya' }).click();
  assert.equal(await style(), 'postcard');
  await page.waitForTimeout(500);

  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(720, 520));
  await page.waitForTimeout(900);
  await shot('8-small');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no sideways scroll');
  const unexpected = problems.filter(p => !/404|Failed to load resource/.test(p));
  assert.deepEqual(unexpected, []);

  // The saved login must survive a restart, encrypted. Machines without a keyring don't save one.
  const saved = path.join(profile, 'server.json');
  if (fs.existsSync(saved)) {
    assert.ok(!fs.readFileSync(saved, 'utf8').includes('demo'), 'password must be encrypted on disk');
    const closed = app.waitForEvent('close');
    await app.evaluate(({ app: a }) => a.quit()).catch(() => {});
    await closed;
    app = await launch();
    const again = await app.firstWindow();
    await again.locator('.chat', { hasText: 'Maya' }).click({ timeout: 15_000 });
    assert.equal(await again.locator('.pane').getAttribute('data-style'), 'postcard', 'looks must survive a restart');
    await again.locator('.who').click();
    await again.getByRole('menuitem', { name: 'Change Look…' }).click();
    await again.getByRole('button', { name: 'Delete your photo 1' }).click();
    await again.getByTitle('Snowy Night', { exact: true }).and(again.locator('[aria-pressed="true"]')).waitFor({ state: 'attached' });
    assert.deepEqual(fs.readdirSync(path.join(profile, 'backgrounds')), []);
  } else {
    console.log('No keyring here, so the saved login was not tested.');
  }
  console.log(`Smoke test passed. Screenshots: ${out}`);
} finally {
  const closed = app.waitForEvent('close');
  await app.evaluate(({ app: a }) => a.quit()).catch(() => {});
  await closed;
  await mock.close();
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
