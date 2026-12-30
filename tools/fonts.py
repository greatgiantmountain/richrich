"""소스에 실제로 쓰인 글자만 담은 글꼴을 받아 fonts/fonts.css에 넣는다. 화면 글자를 바꾼 뒤 다시 실행한다."""
import base64, glob, re, urllib.parse, urllib.request, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text = ''.join(open(f, encoding='utf8').read() for f in glob.glob(root + '/js/*.js') + glob.glob(root + '/*.html'))
ko = ''.join(sorted(set(c for c in text if c.isprintable() and ord(c) < 0x1F000) | set(map(chr, range(32, 127)))))
KJ = '一二三四五六七八九萬東南西北白發中'
fams = [('Yuji Syuku', '400', KJ), ('Shippori Mincho', '500', KJ), ('Shippori Mincho', '700', KJ), ('Zen Maru Gothic', '700', KJ), ('Hahmlet', '700', ko), ('IBM Plex Sans KR', '400', ko), ('IBM Plex Sans KR', '600', ko)]
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/125 Safari/537.36'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA)).read()
out = ['/* tools/fonts.py가 만든 파일. 글꼴은 모두 SIL Open Font License 1.1 */']
for fam, wt, chars in fams:
    for i in range(0, len(chars), 400):
        css = get('https://fonts.googleapis.com/css2?family=%s:wght@%s&text=%s' % (fam.replace(' ', '+'), wt, urllib.parse.quote(chars[i:i + 400]))).decode()
        for m in re.finditer(r'@font-face \{.*?\}', css, re.S):
            url = re.search(r'url\((.*?)\)', m[0])[1]
            out.append(re.sub(r'\s+', ' ', m[0].replace(url, 'data:font/woff2;base64,' + base64.b64encode(get(url)).decode())))
open(root + '/fonts/fonts.css', 'w').write('\n'.join(out))
print(len(ko), 'chars', os.path.getsize(root + '/fonts/fonts.css') // 1024, 'KB')
