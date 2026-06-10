import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

/** kuromoji 형태소 분석 결과 토큰 */
export type Token = {
  /** 표층형 (문장에 나온 그대로) */
  surface: string;
  /** 읽기 (가타카나) */
  reading: string;
  /** 기본형(사전형) */
  basic: string;
  /** 품사 (예: 名詞, 動詞) */
  pos: string;
};

type Props = {
  /** 분석할 문장들 */
  lines: string[];
  onResult: (tokensByLine: Token[][]) => void;
  onError?: (message: string) => void;
  /** 'dict' = 사전 로드 중, 'tokenize' = 분석 중 */
  onStatus?: (stage: string) => void;
};

const KUROMOJI_JS = 'https://cdn.jsdelivr.net/npm/@sglkc/kuromoji@1.1.0/build/kuromoji.js';
const DICT_PATH = 'https://cdn.jsdelivr.net/npm/@sglkc/kuromoji@1.1.0/dict/';

function buildHtml(lines: string[]): string {
  const data = JSON.stringify(lines);
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body>
<script src="${KUROMOJI_JS}"></script>
<script>
  var lines = ${data};
  function post(m){ if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  function run(){
    if (typeof kuromoji === 'undefined'){ post({type:'error', message:'kuromoji 로드 실패'}); return; }
    post({type:'status', stage:'dict'});
    try {
      kuromoji.builder({ dicPath: '${DICT_PATH}' }).build(function(err, tokenizer){
        if (err){ post({type:'error', message:String(err && err.message || err)}); return; }
        post({type:'status', stage:'tokenize'});
        var result = lines.map(function(line){
          return tokenizer.tokenize(line).map(function(t){
            return { surface: t.surface_form, reading: t.reading || '', basic: (t.basic_form && t.basic_form !== '*') ? t.basic_form : t.surface_form, pos: t.pos || '' };
          });
        });
        post({type:'tokens', result: result});
      });
    } catch(e){ post({type:'error', message:String(e)}); }
  }
  run();
</script>
</body>
</html>`;
}

/** 보이지 않는 WebView에서 kuromoji를 돌려 문장을 토큰화한다 (사전은 CDN). */
export function JpTokenizer({ lines, onResult, onError, onStatus }: Props) {
  const html = useMemo(() => buildHtml(lines), [lines]);
  return (
    <WebView
      key={html}
      source={{ html }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      cacheEnabled
      style={styles.hidden}
      onMessage={(e) => {
        try {
          const m = JSON.parse(e.nativeEvent.data) as {
            type: string;
            result?: Token[][];
            message?: string;
            stage?: string;
          };
          if (m.type === 'tokens' && m.result) onResult(m.result);
          else if (m.type === 'error') onError?.(m.message ?? '분석 오류');
          else if (m.type === 'status' && m.stage) onStatus?.(m.stage);
        } catch {
          // ignore
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  hidden: { width: 1, height: 1, position: 'absolute', opacity: 0 },
});
