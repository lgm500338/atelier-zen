# 다국어 (10개 언어)

한국어, 영어, 일본어, 중국어(간체·번체), 스페인어, 포르투갈어, 독일어, 프랑스어, 인도네시아어

- 처음 열면 기기 언어를 따라가요. 지원하지 않는 언어는 영어로 보여요.
- 상단 음표 왼쪽 🌐 버튼에서 바꾸면 그 언어로 고정돼요.
- 주소 뒤에 `?lang=en` 처럼 붙이면 그 언어로 바로 볼 수 있어요 (스토어 스크린샷용).

## 다시 만드는 순서
번역 전 index.html(한국어만 있는 버전)에서:

```
cd src-patch && npm i acorn acorn-walk
node i18n-transform.mjs <번역 전 index.html> /tmp/wrapped.html /tmp/keys.json
python3 i18n-build.py /tmp/wrapped.html ../index.html
```

- `i18n/keys.json` : 번역할 한국어 문장 목록 (번호 순서)
- `i18n/<언어>.txt` : `번호|번역` 한 줄씩. `{0}` `{1}` 자리는 그대로 둬야 해요.
- 문장을 고치려면 해당 언어 파일의 줄만 바꾸고 `i18n-build.py`를 다시 돌리면 돼요.
