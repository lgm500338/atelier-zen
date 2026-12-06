// 다국어 변환: 앱 안의 한국어 문장을 window.__T / window.__TF 호출로 감싸요.
// 사용법: node i18n-transform.mjs <입력 index.html> <출력 index.html> <키 목록 json>
// (acorn, acorn-walk 필요. 한국어로 보면 원래와 똑같이 동작해요.)
import { readFileSync, writeFileSync } from "node:fs";
import * as acorn from "acorn";
import * as walk from "acorn-walk";

const [, , inPath, outPath, keysPath] = process.argv;
let html = readFileSync(inPath, "utf8");
const KO = /[가-힣]/;
const SKIP = /토스|권한이 거부|오류가 발생|apps-in-toss|OS를|이상에서만|이상에서 사용/; // 토스 SDK 내부 오류 문구는 그대로
const keys = new Set();
const q = (s) => JSON.stringify(s);

function must(src, a, b, count = 1) {
  const n = src.split(a).length - 1;
  if (n !== count) throw new Error(`expected ${count}× but found ${n}: ${a.slice(0, 80)}`);
  return src.split(a).join(b);
}

/* ---------- 1) 직접 고칠 곳: 어순이 언어마다 다른 조합 문장 ---------- */
// 애니 풍경 제목: "맑은 날의 시골 역" → 영어 "Country Station on a Clear Day"
html = must(html, "g=`${N(i,Po[c])} ${h}`", 'g=window.__TF("@scene",[N(i,Po[c]),h])');
// 날짜 locale
html = must(html, "toLocaleDateString(`ko-KR`)", "toLocaleDateString(window.__LOC)", 2);
// 푸터 두 번째 줄 + 언어 선택
html = must(html,
  "(0,O.jsx)(`span`,{children:`·`}),(0,O.jsx)(`span`,{children:`멍때리는 아틀리에`})]}),(0,O.jsx)(`div`,{className:`text-center sm:text-right text-stone-400`,children:`© 2026 아이디어믹스랩. All rights reserved.`})",
  "(0,O.jsx)(`span`,{children:`·`}),(0,O.jsx)(`span`,{children:window.__T(\"@footer\")})]}),(0,O.jsx)(window.__AZLang,{R:C,J:O}),(0,O.jsx)(`div`,{className:`text-center sm:text-right text-stone-400`,children:window.__T(\"@copyright\")})");
// 번호 색칠 엔진(인라인 스크립트)의 이어 붙인 문장들
html = must(html, "'내 사진 · ' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일'",
  "window.__TF('내 사진 · {0}월 {1}일', [now.getMonth() + 1, now.getDate()])");
html = must(html, "'이 칸은 ' + (r.c + 1) + '번 색이에요'", "window.__TF('이 칸은 {0}번 색이에요', [r.c + 1])");
html = must(html, "done + ' / ' + all + '칸'", "window.__TF('{0} / {1}칸', [done, all])");
html = must(html, `'<b>완성했어요</b><div style="font-size:.75rem;color:#78716c">마음에 들면 보관함에 간직해 보세요</div>'`,
  `'<b>' + window.__T('완성했어요') + '</b><div style="font-size:.75rem;color:#78716c">' + window.__T('마음에 들면 보관함에 간직해 보세요') + '</div>'`);
// 광고 스크립트
html = must(html, "'짧은 광고를 보면 새 도안 ' + FREE_PER_ROUND + '장을 더 칠할 수 있어요. 내일이 되면 무료 도안이 다시 채워져요.'",
  "window.__TF('짧은 광고를 보면 새 도안 {0}장을 더 칠할 수 있어요. 내일이 되면 무료 도안이 다시 채워져요.', [FREE_PER_ROUND])");
html = must(html, "'광고 보고 도안 ' + FREE_PER_ROUND + '장 더 받기'", "window.__TF('광고 보고 도안 {0}장 더 받기', [FREE_PER_ROUND])");

/* ---------- 2) 스크립트마다 문법 분석 후 한국어 문자열 감싸기 ---------- */
function transformScript(code, isModule) {
  const ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: isModule ? "module" : "script", ranges: true });
  const tpls = [], lits = [];
  walk.fullAncestor(ast, (node, _st, anc) => {
    const parent = anc[anc.length - 2];
    if (node.type === "TemplateLiteral") {
      if (parent && parent.type === "TaggedTemplateExpression") return;
      const raw = node.quasis.map((x) => x.value.cooked ?? x.value.raw).join("");
      if (!KO.test(raw) || SKIP.test(raw)) return;
      tpls.push(node);
    } else if (node.type === "Literal" && typeof node.value === "string") {
      if (!KO.test(node.value) || SKIP.test(node.value)) return;
      if (parent && parent.type === "Property" && parent.key === node && !parent.computed) return;
      if (parent && parent.type === "CallExpression" && parent.callee.type === "MemberExpression" &&
          /^__TF?$/.test(parent.callee.property?.name || "")) {
        // 이미 감싼 것: 키만 기록
        keys.add(node.value); return;
      }
      lits.push(node);
    }
  });
  const all = [...tpls, ...lits].sort((a, b) => a.start - b.start);
  // 바깥쪽부터 처리하고, 템플릿 안의 ${식}은 재귀로 처리
  function render(start, end) {
    let out = "", pos = start;
    for (const n of all) {
      if (n.start < pos || n.end > end) continue;
      out += code.slice(pos, n.start) + rewrite(n);
      pos = n.end;
    }
    return out + code.slice(pos, end);
  }
  function rewrite(n) {
    if (n.type === "Literal") { keys.add(n.value); return `window.__T(${q(n.value)})`; }
    const parts = [], args = [];
    n.quasis.forEach((qs, i) => {
      parts.push((qs.value.cooked ?? qs.value.raw).replace(/[{}]/g, (c) => (c === "{" ? "{{" : "}}")));
      if (i < n.expressions.length) {
        const e = n.expressions[i];
        parts.push(`{${i}}`);
        args.push(render(e.start, e.end));
      }
    });
    const key = parts.join("");
    keys.add(key);
    return args.length ? `window.__TF(${q(key)},[${args.join(",")}])` : `window.__T(${q(key)})`;
  }
  return render(0, code.length);
}

let out = "", pos = 0, n = 0;
const re = /<script( type="module" crossorigin)?>/g;
let m;
while ((m = re.exec(html))) {
  const start = m.index + m[0].length;
  const end = html.indexOf("</script>", start);
  const code = html.slice(start, end);
  out += html.slice(pos, start) + (KO.test(code) ? transformScript(code, !!m[1]) : code);
  pos = end; re.lastIndex = end; n++;
}
out += html.slice(pos);
// 문자열 안에 들어 있던 '<script>' 조각은 건너뛰어졌는지 확인용
writeFileSync(outPath, out);
writeFileSync(keysPath, JSON.stringify([...keys], null, 1));
console.log("scripts", n, "keys", keys.size);
