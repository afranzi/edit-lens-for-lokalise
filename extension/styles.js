/* Adopted into shadow roots. Colours, sizes and the diff look follow the classic app's own theme,
   light and dark; the font is taken from the page (see UI.shadow). */
globalThis.TD_CSS = `
:host{all:initial;display:block;--bg:#fff;--mid:#f9fafc;--tx:#333;--mut:#6b6b6b;--bd:#ccc;--bl:#e4e7ec;--link:#274bd1;--pri:#274bd1;--prih:#1f3cac;--sel:#eaf0fb;--seltx:#3f67a5;
--edited:#5489dc;--retranslated:#fec02f;--new_content:#30a64a;--unchanged:#ccc;
--delb:#fae6e8;--delt:#a42a37;--insb:#e5f4e8;--inst:#1e682e;--warnb:#fff7e5;--warnt:#7f6018;--track:#f0f1f3;
--mt:#5489dc;--tm:#30a64a;--ai:#7a4fd6;--human:#fec02f;--api:#355689;--import:#808080;--offline:#bf9023;--other:#ccc;
font-size:13px;line-height:18px;color:var(--tx)}
:host([data-dark]){color-scheme:dark;--bg:#2e2e2e;--mid:#363638;--tx:#e0e0e0;--mut:#bbb;--bd:#777;--bl:#505050;--link:#9bb9f0;--pri:#4a78c1;--prih:#5489dc;--sel:#3d5072;--seltx:#e4edff;
--edited:#6697e0;--retranslated:#fec848;--new_content:#63c678;--unchanged:#777;--delb:#6b2f37;--delt:#ffd3d7;--insb:#3f5c46;--inst:#dcffe3;--warnb:#5c4d2a;--warnt:#fff4dc;--track:#444;--ai:#b79cf5}
*{box-sizing:border-box}button,input{font:inherit;color:inherit}[hidden]{display:none!important}
:focus-visible{outline:2px solid var(--edited);outline-offset:1px}
.mut{color:var(--mut)}.num{font-variant-numeric:tabular-nums;text-align:right}.sp{flex:1}
a{color:var(--link);text-decoration:none}a:hover{text-decoration:underline}
.btn{height:28px;padding:0 12px;border:1px solid var(--bd);border-radius:4px;background:var(--bg);color:var(--tx);cursor:pointer;font-size:12px;white-space:nowrap}
.btn:hover{background:var(--mid)}.btn.p{background:var(--pri);border-color:var(--pri);color:#fff}.btn.p:hover{background:var(--prih)}
.bar{display:flex;height:6px;width:100%;border-radius:99px;overflow:hidden;background:var(--track)}.bar.lg{height:8px}.bar i{height:100%}
.edited{background:var(--edited)}.retranslated{background:var(--retranslated)}.new_content{background:var(--new_content)}.unchanged{background:var(--unchanged)}
.machine_translation{background:var(--mt)}.translation_memory{background:var(--tm)}.ai{background:var(--ai)}.human_translation{background:var(--human)}.api{background:var(--api)}.import{background:var(--import)}.offline{background:var(--offline)}.other{background:var(--other)}
.sw{width:8px;height:8px;border-radius:2px;flex:none;display:inline-block}
.pill{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border-radius:99px;white-space:nowrap;background:var(--track);color:var(--mut)}.pill::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor}
.pill.ok,.pill.new_content{background:var(--insb);color:var(--inst)}.pill.edited,.pill.info{background:var(--sel);color:var(--seltx)}.pill.retranslated,.pill.warn{background:var(--warnb);color:var(--warnt)}
/* language rows inside an expanded card */
.langs{margin-top:16px;border-top:1px solid var(--bl)}
.lr{display:grid;grid-template-columns:minmax(110px,1fr) minmax(110px,1fr) 140px minmax(120px,2fr) minmax(110px,.8fr) 56px 52px 20px;gap:16px;align-items:center;width:100%;padding:10px 12px;border:0;border-bottom:1px solid var(--bl);background:none;text-align:left}
.lr.h{padding-block:8px;color:var(--mut);font-weight:600}button.lr{cursor:pointer}button.lr:hover{background:var(--bg)}.lr b{font-weight:500;color:var(--link)}
.chev{display:flex;justify-content:center;color:var(--mut)}
/* side panel */
dialog{border:0;padding:0;margin:0 0 0 auto;width:min(1120px,calc(100vw - 64px));max-width:none;height:100vh;max-height:none;background:var(--bg);color:var(--tx);box-shadow:-2px 0 24px rgba(0,0,0,.18)}
dialog::backdrop{background:rgba(20,24,32,.32)}
.app{display:flex;flex-direction:column;height:100%}
.top{display:flex;align-items:flex-start;gap:16px;padding:20px 24px 16px}
.top h2{font-size:21px;line-height:29px;font-weight:400;margin:0;overflow-wrap:anywhere}.top p{margin:2px 0 0;color:var(--mut)}
.x{border:0;background:none;width:32px;height:32px;border-radius:4px;cursor:pointer;color:var(--mut);display:grid;place-items:center;margin:-2px -8px 0 auto;flex:none}.x:hover{background:var(--mid)}
.tabs{display:flex;gap:4px 20px;flex-wrap:wrap;padding:0 24px;border-bottom:1px solid var(--bl);flex:none}
.tab{border:0;background:none;padding:8px 0 9px;cursor:pointer;border-bottom:2px solid transparent}.tab i{font-style:normal;color:var(--mut);margin-left:6px;font-variant-numeric:tabular-nums}
.tab[aria-selected=true]{border-color:var(--pri);color:var(--link);font-weight:500}.tab:hover{color:var(--link)}
.menu{display:flex;align-items:center;gap:12px;padding:0 24px 14px;border-bottom:1px solid var(--bl);position:relative}
.lm{display:inline-flex;align-items:center;gap:10px;height:32px;font-size:13px}
.pop{position:absolute;top:36px;left:24px;z-index:5;width:340px;background:var(--bg);border:1px solid var(--bd);border-radius:6px;box-shadow:0 6px 20px rgba(0,0,0,.18);padding:8px 0}
.pop input{display:block;width:calc(100% - 16px);margin:0 8px 6px;height:30px;padding:0 9px;border:1px solid var(--bd);border-radius:4px;background:var(--bg)}
#ll{max-height:min(380px,60vh);overflow:auto}.lo{display:grid;grid-template-columns:minmax(0,1fr) 60px 48px;gap:8px;padding:6px 16px;cursor:pointer}.lo.h{color:var(--mut);cursor:default;padding-right:16px}
.lo.on{background:var(--mid)}.lo[aria-selected=true]{background:var(--sel);color:var(--seltx)}.lo[aria-selected=true].on{box-shadow:inset 3px 0 0 var(--edited)}
.notice{display:flex;align-items:center;gap:12px;padding:8px 24px;background:var(--warnb);color:var(--warnt)}.busy{opacity:.5}
.pager{display:flex;align-items:center;gap:10px;margin-left:12px}.btn:disabled{opacity:.45;cursor:default}.all{padding:12px 0 2px}
.main{flex:1;overflow:auto;min-height:0;overflow-anchor:none}
.sum{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1fr);gap:40px;padding:20px 24px 22px}
.sum section{display:flex;flex-direction:column;gap:10px;min-width:0}.sum h3{margin:0;font-size:13px;font-weight:600}
.score{display:flex;gap:28px}.score span{display:block;font-size:10px;line-height:14px;color:var(--mut)}.score b{font-size:21px;line-height:29px;font-weight:400;font-variant-numeric:tabular-nums}
.leg{display:grid;gap:5px 24px;grid-template-columns:repeat(2,minmax(0,1fr))}.leg div{display:flex;align-items:center;gap:8px}.leg span:last-child{margin-left:auto;font-variant-numeric:tabular-nums}.leg i{font-style:normal;color:var(--mut);margin-left:6px}
.leg .sw{margin:0}
.leg.one{grid-template-columns:1fr}
.stick{position:sticky;top:0;z-index:2;background:var(--bg)}.tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 24px;background:var(--bg);border-top:1px solid var(--bl)}
.chip{padding:2px 10px;border:1px solid var(--bd);border-radius:99px;background:none;cursor:pointer}.chip i{font-style:normal;color:var(--mut);margin-left:4px}.chip:hover{background:var(--mid)}
.chip[aria-pressed=true]{border-color:var(--edited);background:var(--sel);color:var(--seltx)}.chip[aria-pressed=true] i{color:inherit}
.tools input{height:26px;width:150px;border:1px solid var(--bd);border-radius:4px;padding:0 9px;background:var(--bg)}
.seg{display:inline-flex;border:1px solid var(--bd);border-radius:4px;overflow:hidden}.seg button{border:0;background:none;padding:3px 11px;cursor:pointer}.seg button+button{border-left:1px solid var(--bd)}.seg button[aria-pressed=true]{background:var(--sel);color:var(--seltx)}
.seg button:focus-visible{outline-offset:-2px}
.rows{border-top:1px solid var(--bl)}
.r{display:grid;grid-template-columns:minmax(110px,1fr) minmax(0,3fr) 44px 112px 54px 36px 36px;gap:14px;align-items:start;padding:10px 24px;border-bottom:1px solid var(--bl)}
.rows.split .r{grid-template-columns:minmax(140px,.8fr) minmax(0,1.6fr) minmax(0,1.6fr) 44px 112px 54px 36px 36px}
.r.h{color:var(--mut);font-weight:600;padding-block:7px}
.r.k{position:relative}.r.k:hover,.r.cur{background:var(--mid)}.r.cur{outline:2px solid var(--edited);outline-offset:-2px}
.or{position:absolute;left:0;top:0;bottom:0;width:18px;display:block}.or i{position:absolute;left:0;top:2px;bottom:2px;width:4px;border-radius:0 3px 3px 0;transition:width .12s}.or:hover i{width:7px}.tip .dot{width:12px;height:12px;border-radius:4px;flex:none;margin-left:3px}
.kn{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;overflow-wrap:anywhere}
.tx{font-size:14px;line-height:21px;white-space:pre-wrap;overflow-wrap:anywhere;unicode-bidi:plaintext}
del,ins{border-radius:3px;padding:1px 3px;text-decoration:none;-webkit-box-decoration-break:clone;box-decoration-break:clone}
del{background:var(--delb);color:var(--delt)}.inl del{text-decoration:line-through;text-decoration-thickness:1px}ins{background:var(--insb);color:var(--inst)}del+ins{margin-inline-start:4px}
.form{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:var(--mut)}.pl+.pl{margin-top:3px}
.src{font-size:13px;line-height:19px;color:var(--mut);padding-bottom:6px;margin-bottom:6px;position:relative}.src::after{content:"";position:absolute;left:0;bottom:0;width:48px;border-top:1px solid var(--bd)}
.src.chg .tx{font-size:13px;line-height:19px;background:var(--warnb);color:var(--tx);border-radius:4px;padding:2px 5px;margin-left:-5px;display:inline-block}
.foot{display:flex;gap:12px;align-items:center;padding:14px 24px 32px}
.state{padding:56px 24px;text-align:center;color:var(--mut);max-width:440px;margin:auto}.state b{display:block;color:var(--tx);font-size:15px;font-weight:500;margin-bottom:4px}.state .btn{margin-top:14px}
.task{display:flex;gap:16px;width:100%;padding:11px 24px;border:0;border-bottom:1px solid var(--bl);background:none;text-align:left;cursor:pointer}.task:hover{background:var(--mid)}
.fab{position:fixed;right:88px;bottom:28px;z-index:2147483000;height:34px;box-shadow:0 2px 10px rgba(0,0,0,.2)}
.who{display:flex;align-items:center;gap:7px;min-width:0;color:var(--tx)}.av{width:20px;height:20px;border-radius:99px;background:var(--sel);color:var(--seltx);font-size:9px;font-weight:600;display:grid;place-items:center;flex:none}.av.big{width:32px;height:32px;font-size:12px}
.a0{background:#dbe8fb;color:#234f94}.a1{background:#dff2e3;color:#1e682e}.a2{background:#fdeccd;color:#7a5410}.a3{background:#ece3fb;color:#5a34a6}.a4{background:#fbe0e6;color:#9a2c49}.a5{background:#d9f0f2;color:#1b626b}
:host([data-dark]) .a0{background:#33507d;color:#dbe8ff}:host([data-dark]) .a1{background:#2f5a3a;color:#d6f7dd}:host([data-dark]) .a2{background:#66501f;color:#ffeac0}:host([data-dark]) .a3{background:#513d7d;color:#eadfff}:host([data-dark]) .a4{background:#6b3344;color:#ffdce5}:host([data-dark]) .a5{background:#29565c;color:#d3f5f8}
.av.q{background:none;border:1px dashed var(--bd);color:var(--mut);font-weight:400}.au .av{width:24px;height:24px;font-size:10px;margin-top:-2px;transition:box-shadow .12s}.au .av:hover{box-shadow:0 0 0 3px var(--sel)}
.tip{position:fixed;z-index:9;display:flex;align-items:center;gap:10px;max-width:270px;padding:10px 14px 10px 11px;border-radius:8px;background:#22262e;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.28);pointer-events:none;opacity:0;visibility:hidden;transform:translateY(4px) scale(.97);transform-origin:var(--x,50%) 100%;transition:opacity .13s,transform .13s cubic-bezier(.2,.9,.3,1.3)}
.tip.below{transform-origin:var(--x,50%) 0}.tip.show{opacity:1;visibility:visible;transform:none}.tip b{display:block;font-weight:500;font-size:14px;line-height:19px}.tip small{display:block;font-size:12px;line-height:16px;color:#c3c8d2}
.tip::after{content:"";position:absolute;left:var(--x,50%);bottom:-4px;width:9px;height:9px;margin-left:-4.5px;background:inherit;transform:rotate(45deg);border-radius:1px}.tip.below::after{bottom:auto;top:-4px}
:host([data-dark]) .tip{background:#f2f3f5;color:#22262e}:host([data-dark]) .tip small{color:#555b66}
.ais{white-space:nowrap}.nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.au{min-width:0}
@media (max-width:1000px){.r.k .num::before{content:attr(data-l);display:block;font-size:10px;line-height:13px;color:var(--mut)}dialog{width:100vw}.sum{grid-template-columns:1fr;gap:20px}.r{grid-template-columns:minmax(0,1fr) 28px 110px 54px 36px 36px}.r>.c{grid-column:1/-1;order:9}.rows.split .r{grid-template-columns:minmax(0,1fr) 28px 110px 54px 36px 36px}.rows.split .r>.c1{grid-column:1/2}.rows.split .r>.c2{grid-column:2/-1}.r.h{display:none}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;
