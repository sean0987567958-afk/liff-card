/* Public business-card content only; no visitor profile or token is stored. */
(() => {
  'use strict';
  const c = window.CARD_CONFIG;
  const $ = id => document.getElementById(id);
  const status = message => { $('status').textContent = message; };
  const httpsUrl = value => { try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } };
  const publicUrl = () => httpsUrl(c.siteUrl) || new URL('./', location.href).href;
  const shareUrl = () => c.liffId ? `https://liff.line.me/${encodeURIComponent(c.liffId)}` : publicUrl();
  ['name', 'company', 'role', 'intro'].forEach(key => { $(key).textContent = c[key] || ''; });
  document.title = `${c.name}｜電子名片`;
  ['name', 'company', 'role'].forEach(key => { $(`about-${key}`).textContent = c[key] || '待補充'; });
  const track = $('carousel');
  const pages = Array.from(track.children);
  let currentPage = 0;
  const updatePage = () => {
    currentPage = pages.reduce((best, page, i) => Math.abs(page.offsetLeft - pages[0].offsetLeft - track.scrollLeft) < Math.abs(pages[best].offsetLeft - pages[0].offsetLeft - track.scrollLeft) ? i : best, 0);
    $('page-count').textContent = `${currentPage + 1} / ${pages.length}`;
    $('previous').disabled = currentPage === 0;
    $('next').disabled = currentPage === pages.length - 1;
  };
  const movePage = direction => {
    const next = Math.max(0, Math.min(pages.length - 1, currentPage + direction));
    track.scrollTo({ left: pages[next].offsetLeft - pages[0].offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  track.addEventListener('scroll', updatePage, { passive: true });
  track.addEventListener('keydown', event => {
    if (event.target !== track) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); movePage(event.key === 'ArrowRight' ? 1 : -1); }
  });
  $('previous').addEventListener('click', () => movePage(-1));
  $('next').addEventListener('click', () => movePage(1));
  window.addEventListener('resize', updatePage);
  updatePage();
  $('avatar').textContent = Array.from(c.name || 'N')[0];
  if (c.avatarUrl) {
    const img = document.createElement('img'); img.alt = c.name;
    img.src = c.avatarUrl; img.onerror = () => { $('avatar').textContent = Array.from(c.name || 'N')[0]; };
    $('avatar').replaceChildren(img);
  }
  (c.services || []).forEach(label => { const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = label; $('services').append(tag); });
  const lineUrl = httpsUrl(c.lineUrl);
  $('line').hidden = false;
  if (lineUrl) { $('line').href = lineUrl; }
  else { $('line').setAttribute('aria-disabled', 'true'); $('line').textContent = '加 LINE 聯絡（待設定）'; }
  function row(label, value, icon, href) {
    if (!value) return;
    const el = document.createElement(href ? 'a' : 'div'); el.className = 'contact-row';
    if (href) { el.href = href; if (href.startsWith('https:')) { el.target = '_blank'; el.rel = 'noopener noreferrer'; } }
    const symbol = document.createElement('span'); symbol.className = 'contact-icon'; symbol.textContent = icon; symbol.setAttribute('aria-hidden', 'true');
    const text = document.createElement('span'); const small = document.createElement('small'); small.textContent = label;
    text.append(small, document.createTextNode(value)); el.append(symbol, text); $('contacts').append(el);
  }
  row('PHONE', c.phone, '☎', c.phone ? `tel:${c.phone.replace(/[^+\d]/g, '')}` : '');
  row('EMAIL', c.email, '＠', c.email ? `mailto:${encodeURIComponent(c.email)}` : '');
  row('WEBSITE', httpsUrl(c.website), '⌘', httpsUrl(c.website));
  row('LOCATION', c.location, '◎');
  if (!$('contacts').children.length) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = '聯絡資訊即將更新，期待與你認識。'; $('contacts').append(p); }
  const escapeVcard = value => String(value || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
  $('save').addEventListener('click', () => {
    const fields = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeVcard(c.name)}`, `N:${escapeVcard(c.name)};;;;`, `ORG:${escapeVcard(c.company)}`, `TITLE:${escapeVcard(c.role)}`];
    if (c.phone) fields.push(`TEL;TYPE=CELL:${escapeVcard(c.phone)}`);
    if (c.email) fields.push(`EMAIL:${escapeVcard(c.email)}`);
    fields.push(`URL:${escapeVcard(shareUrl())}`, 'END:VCARD');
    const url = URL.createObjectURL(new Blob([fields.join('\r\n') + '\r\n'], { type: 'text/vcard;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'contact.vcf'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    status('已產生聯絡人檔案；請開啟檔案加入通訊錄。若 LINE 無法下載，請用外部瀏覽器開啟。');
  });
  async function copyLink() {
    try { await navigator.clipboard.writeText(shareUrl()); status('名片連結已複製。'); }
    catch { status(`請長按複製連結：${shareUrl()}`); }
  }
  $('copy').addEventListener('click', copyLink);
  let ready = false;
  const details = [c.company, c.role, c.phone && `手機：${c.phone}`, c.email && `Email：${c.email}`,
    c.services?.length && `專長：${c.services.join('、')}`].filter(Boolean);
  // Building this payload does not open a picker or send any message.
  const profileBubble = {
    type: 'bubble', size: 'mega',
    header: { type: 'box', layout: 'vertical', height: '140px', backgroundColor: '#213D61', paddingAll: '0px', contents: [] },
    body: { type: 'box', layout: 'vertical', paddingAll: '20px', spacing: 'sm', contents: [
      { type: 'text', text: c.name || '你的姓名', size: 'xl', weight: 'bold', color: '#15395F', wrap: true },
      ...details.map((text, index) => ({ type: 'text', text, size: index === 0 ? 'sm' : 'xs', color: '#7C8693', wrap: true }))
    ] },
    footer: { type: 'box', layout: 'vertical', paddingAll: '10px', contents: [
      { type: 'button', style: 'primary', color: '#06C755', action: { type: 'uri', label: lineUrl ? '加 LINE 聯絡' : '查看電子名片', uri: lineUrl || shareUrl() } }
    ] }
  };
  const textItem = (text, options = {}) => ({ type: 'text', text: text || '待補充', size: 'sm', color: '#53677D', wrap: true, ...options });
  const sectionBubble = (title, color, contents) => ({
    type: 'bubble', size: 'mega',
    header: { type: 'box', layout: 'vertical', height: '110px', backgroundColor: color, justifyContent: 'flex-end', paddingAll: '20px', contents: [textItem(title, { size: 'xl', color: '#FFFFFF', weight: 'bold' })] },
    body: { type: 'box', layout: 'vertical', spacing: 'lg', paddingAll: '20px', contents }
  });
  const aboutBubble = sectionBubble('關於我', '#4435CD', [
    textItem(c.intro), { type: 'separator', color: '#E8ECF0' },
    ...[['姓名', c.name], ['公司／學校', c.company], ['職稱／身分', c.role]].map(([label, value]) => ({ type: 'box', layout: 'horizontal', spacing: 'md', contents: [textItem(label, { flex: 2, color: '#8190A0' }), textItem(value, { flex: 3, align: 'end' })] }))
  ]);
  const servicesBubble = sectionBubble('服務與專長', '#EF7900', [
    textItem('我能提供的協助', { color: '#8190A0' }),
    ...(c.services?.length ? c.services : ['歡迎洽詢']).map(service => textItem(`• ${service}`)),
    textItem('歡迎聯繫我，聊聊你的想法與合作機會。')
  ]);
  window.CARD_MESSAGE = { type: 'flex', altText: `${c.name}的電子名片｜左右滑動查看更多`, contents: { type: 'carousel', contents: [profileBubble, aboutBubble, servicesBubble] } };
  async function init() {
    if (!c.liffId) { status('名片預覽中'); return; }
    if (!window.liff) { status('LINE 服務未載入，仍可瀏覽與複製名片連結。'); return; }
    try { await liff.init({ liffId: c.liffId }); ready = true; status(''); }
    catch { status('LINE 連線未完成，仍可瀏覽與複製名片連結。'); }
  }
  $('share').addEventListener('click', async () => {
    const button = $('share'); button.disabled = true;
    try {
      if (ready && !liff.isLoggedIn()) {
        liff.login({ redirectUri: publicUrl() }); return;
      }
      if (ready && liff.isApiAvailable('shareTargetPicker')) {
        const result = await liff.shareTargetPicker([window.CARD_MESSAGE]);
        status(result ? '名片已分享。' : '已取消分享。');
      } else if (navigator.share) {
        await navigator.share({ title: `${c.name}的電子名片`, url: shareUrl() }); status('');
      } else { await copyLink(); }
    } catch (error) { if (error.name !== 'AbortError') status('分享未完成，請使用「複製名片連結」再傳給好友。'); }
    finally { button.disabled = false; }
  });
  init();
})();
