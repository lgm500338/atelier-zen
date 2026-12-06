/* 멍때리는 아틀리에 — 다국어 (가장 먼저 실행)
 * - 처음엔 기기 언어를 따라가고, 푸터에서 직접 고르면 그 언어로 고정
 * - 지원하지 않는 언어는 영어로
 * - window.__T(한국어) / window.__TF(한국어 틀, [값]) 로 번역
 */
(function () {
  'use strict';
  var LANGS = [
    ['ko', '한국어'], ['en', 'English'], ['ja', '日本語'], ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文'],
    ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch'], ['fr', 'Français'], ['id', 'Bahasa Indonesia']
  ];
  var LOCALES = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', id: 'id-ID' };
  var D = window.__I18N || {};

  function pick(tag) {
    tag = String(tag || '').toLowerCase();
    if (!tag) return null;
    if (tag.indexOf('zh') === 0) return /hant|tw|hk|mo/.test(tag) ? 'zh-Hant' : 'zh-Hans';
    var base = tag.split(/[-_]/)[0];
    if (base === 'in') base = 'id';
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === base) return base;
    return null;
  }
  var lang = null;
  try {
    var q = (location.search.match(/[?&]lang=([^&]+)/) || [])[1]; // 미리보기·스토어 스크린샷용
    if (q) lang = pick(decodeURIComponent(q));
  } catch (e) {}
  if (!lang) try { lang = pick(localStorage.getItem('az_lang')); } catch (e) {}
  if (!lang) {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (var i = 0; i < list.length && !lang; i++) lang = pick(list[i]);
  }
  if (!lang) lang = 'en';

  window.__L = lang;
  window.__LOC = LOCALES[lang];
  var dict = D[lang] || {}, base = D.ko || {};

  function T(k) {
    if (k == null) return k;
    var s = String(k), m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
    var v = dict[core];
    if (v == null) v = base[core];
    if (v == null) return s;
    return m[1] + v + m[3];
  }
  function TF(k, args) {
    return T(k).replace(/\{\{|\}\}|\{(\d+)\}/g, function (t, i) {
      if (t === '{{') return '{';
      if (t === '}}') return '}';
      var v = args[+i];
      return v == null ? '' : String(v);
    });
  }
  window.__T = T;
  window.__TF = TF;

  try {
    document.documentElement.lang = lang === 'zh-Hans' ? 'zh-CN' : lang === 'zh-Hant' ? 'zh-TW' : lang;
    document.title = T('@title');
  } catch (e) {}

  // 상단 헤더의 언어 버튼 (음표 왼쪽) — 누르면 기기 기본 언어 목록이 열려요
  var SHORT = { ko: '한', en: 'EN', ja: '日', 'zh-Hans': '简', 'zh-Hant': '繁', es: 'ES', pt: 'PT', de: 'DE', fr: 'FR', id: 'ID' };
  window.__AZLang = function (props) {
    var J = props.J, sm = props.size === 'sm';
    var ic = 14;
    return J.jsxs('label', {
      className: 'relative flex items-center rounded-lg border bg-white border-stone-200 text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer shrink-0',
      style: { padding: sm ? '7px 8px' : '8px 6px', gap: sm ? 4 : 3 },
      title: 'Language',
      children: [
        J.jsxs('svg', { width: ic, height: ic, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', className: 'text-blue-700', 'aria-hidden': 'true', children: [
          J.jsx('circle', { cx: 12, cy: 12, r: 10 }),
          J.jsx('path', { d: 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20' }),
          J.jsx('path', { d: 'M2 12h20' })
        ] }),
        J.jsx('span', { className: 'font-semibold leading-none', style: { fontSize: sm ? 11 : 10, letterSpacing: '-0.02em' }, children: SHORT[lang] || lang }),
        J.jsx('select', {
          'aria-label': 'Language',
          value: lang,
          onChange: function (e) {
            try { localStorage.setItem('az_lang', e.target.value); } catch (er) {}
            var u = location.href.replace(/([?&])lang=[^&]*&?/, '$1').replace(/[?&]$/, '');
            if (u === location.href) location.reload(); else location.replace(u);
          },
          style: { position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', fontSize: 16 },
          children: LANGS.map(function (l) { return J.jsx('option', { value: l[0], children: l[1] }, l[0]); })
        })
      ]
    });
  };
})();
