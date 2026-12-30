# 자개 리치

가상 플레이어 셋과 두는 1인용 리치마작 게임입니다. 설치할 것 없이 `index.html`을 브라우저로 열면 됩니다. 그림과 소리는 모두 코드로 만듭니다.

- `js/engine.js` 규칙, 점수, 국 진행
- `js/ai.js` 가상 플레이어의 판단
- `js/sound.js` 패 부딪힘, 34종 고유음, 화료 효과음 합성
- `js/faces.js` 패 그림
- `js/stage.js` WebGL2 조명과 상 (그래픽 테마는 `THEMES`)
- `js/main.js` 화면, 연출, 조작
- `preview.html` 아트·사운드 시안을 비교하는 페이지

## 점검

```
npm test                 # 규칙 단위 검사, 자동 대국, 소리 검사
node tools/audio.js      # 44.1/48/96kHz 장치에서 소리가 나는지 (Playwright)
node tools/play.js d 1400 850 50   # 브라우저에서 자동으로 두며 화면 찍기 (Playwright)
```

화면의 글자를 바꾸면 `python3 tools/fonts.py`로 글꼴을 다시 만듭니다. 글꼴(Yuji Syuku, Hahmlet, IBM Plex Sans KR)은 SIL Open Font License 1.1입니다.
