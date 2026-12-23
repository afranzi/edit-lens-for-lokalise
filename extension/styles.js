/* Adopted into shadow roots. Colours, sizes and the diff look follow the classic app's own theme,
   light and dark; the font is taken from the page (see UI.shadow). */
globalThis.TD_CSS = `
:host{all:initial;display:block;
--bg:var(--lok-color-background-surface-default,#fff);--mid:var(--lok-color-background-surface-middle,#f7fafc);--tx:var(--lok-color-text-default,#101314);--mut:var(--lok-color-text-light-default,#535657);
--bd:var(--lok-color-border-input-default,#cbd5e0);--bdh:var(--lok-color-border-input-hover,#a0aec0);--bl:var(--lok-color-border-disabled,#e2e8f0);--link:var(--lok-color-text-link-default,#1d4ed8);
--pri:var(--lok-color-background-button-accent-primary-default,#1d4ed8);--prih:var(--lok-color-background-button-accent-primary-hover,#0033a0);--pritx:var(--lok-color-text-button-accent-primary-default,#eff6ff);
--btx:var(--lok-color-text-button-accent-secondary-default,#172d6e);--hov:var(--lok-color-background-button-accent-secondary-hover,#091e420f);--foc:var(--lok-color-border-active,#3b82f6);
--sel:var(--lok-color-background-active,#eff6ff);--seltx:var(--lok-color-text-active,#1d4ed8);--track:var(--lok-color-background-progress-default,#edf2f7);--ph:var(--lok-color-text-input-placeholder,#9fa1a1);
--edited:#5489dc;--retranslated:#fec02f;--new_content:#30a64a;--unchanged:#cbd5e0;
--delb:#fae6e8;--delt:#a42a37;--insb:#e5f4e8;--inst:#1e682e;--warnb:#fff7e5;--warnt:#7f6018;
--mt:#5489dc;--tm:#30a64a;--ai:#7a4fd6;--human:#fec02f;--api:#355689;--import:#808080;--offline:#bf9023;--other:#ccc;
font-size:13px;line-height:18px;color:var(--tx)}
:host([data-dark]){color-scheme:dark;
--bg:var(--lok-color-background-surface-default,#101214);--mid:var(--lok-color-background-surface-middle,#1d2125);--tx:var(--lok-color-text-default,#f1f3f4);--mut:var(--lok-color-text-light-default,#b8babc);
--bd:var(--lok-color-border-input-default,#454f59);--bdh:var(--lok-color-border-input-hover,#596773);--bl:var(--lok-color-border-disabled,#38414a);--link:var(--lok-color-text-link-default,#bfdbfe);
--pri:var(--lok-color-background-button-accent-primary-default,#bfdbfe);--prih:var(--lok-color-background-button-accent-primary-hover,#dbeafe);--pritx:var(--lok-color-text-button-accent-primary-default,#172d6e);
--btx:var(--lok-color-text-button-accent-secondary-default,#eff6ff);--hov:var(--lok-color-background-button-accent-secondary-hover,#bcd6f00a);--foc:var(--lok-color-border-active,#93c5fd);
--sel:var(--lok-color-background-active,#172d6e);--seltx:var(--lok-color-text-active,#bfdbfe);--track:var(--lok-color-background-progress-default,#282e33);--ph:var(--lok-color-text-input-placeholder,#6d6f71);
--edited:#6697e0;--retranslated:#fec848;--new_content:#63c678;--unchanged:#596773;--delb:#6b2f37;--delt:#ffd3d7;--insb:#24482d;--inst:#dcffe3;--warnb:#5c4d2a;--warnt:#fff4dc;--ai:#b79cf5}
*{box-sizing:border-box}button,input{font:inherit;color:inherit}[hidden]{display:none!important}
:focus-visible{outline:2px solid var(--foc);outline-offset:1px}
.mut{color:var(--mut)}.num{font-variant-numeric:tabular-nums;text-align:right}.sp{flex:1}
a{color:var(--link);text-decoration:none}a:hover{text-decoration:underline}
.btn{height:30px;padding:0 12px;border:1px solid var(--bd);border-radius:4px;background:none;color:var(--btx);cursor:pointer;font-size:12px;white-space:nowrap}
.btn:hover{background:var(--hov);border-color:var(--bdh)}.btn.p{background:var(--pri);border-color:var(--pri);color:var(--pritx)}.btn.p:hover{background:var(--prih);border-color:var(--prih)}
.fl{width:18px;height:auto;box-shadow:0 0 0 1px #8884;margin-right:6px;border-radius:2px;vertical-align:-2px;flex:none}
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
dialog{border:0;border-left:1px solid var(--bl);padding:0;margin:0 0 0 auto;width:min(1120px,calc(100vw - 64px));max-width:none;height:100vh;max-height:none;background:var(--bg);color:var(--tx);box-shadow:-2px 0 24px rgba(0,0,0,.18)}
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
.back{display:inline-flex;align-items:center;gap:4px;margin:-4px 0 4px -6px;padding:2px 8px 2px 4px;border:0;border-radius:4px;background:none;color:var(--link);cursor:pointer}.back:hover{background:var(--mid)}
/* closed task list */
.lt{gap:8px;padding-block:0 14px;border:0}.lt .btn b{font-weight:500}
.ddw{position:relative}.dd{display:inline-flex;align-items:center;gap:6px}.ddt{white-space:pre}.dd[aria-expanded=true] svg{transform:scaleY(-1)}
.ddm{position:absolute;top:calc(100% + 4px);left:0;z-index:6;min-width:210px;padding:4px 0;border:1px solid var(--bd);border-radius:4px;background:var(--bg);box-shadow:0 0 5px #0003}
.ddm button{display:flex;align-items:center;gap:8px;width:100%;padding:8px 12px 8px 10px;border:0;background:none;color:var(--tx);text-align:left;cursor:pointer}.ddm button:hover,.ddm button:focus-visible{background:var(--sel);outline:0}.ddm .num{margin-left:auto;padding-left:16px}
.tick{display:flex;width:14px;visibility:hidden;color:var(--link)}[aria-checked=true]>.tick{visibility:visible}
.ib{display:grid;place-items:center;width:24px;height:24px;padding:0;border:0;border-radius:4px;background:none;color:var(--mut);cursor:pointer;flex:none}.ib:hover{background:var(--hov);color:var(--tx)}
.srch{display:flex;align-items:center;gap:8px;width:300px;height:30px;padding:0 4px 0 8px;border:1px solid var(--bd);border-radius:4px;background:var(--bg);color:var(--ph);cursor:text;transition:border-color .12s}.srch:hover{border-color:var(--bdh)}.srch:focus-within{border-color:var(--foc);color:var(--foc)}
.srch svg{flex:none}.tools .srch input{flex:1;width:auto;min-width:0;height:100%;padding:0;border:0;border-radius:0;background:none;color:var(--tx);outline:0}.srch input::placeholder{color:var(--ph)}
.task{display:grid;grid-template-columns:minmax(0,1fr) 160px 80px 178px 40px 38px 92px 14px;gap:18px;align-items:center;width:100%;min-height:62px;padding:10px 24px;border:0;border-bottom:1px solid var(--bl);background:none;text-align:left;scroll-margin:72px 0 12px}
button.task{cursor:pointer}button.task:hover{background:var(--mid)}button.task:focus-visible{outline-offset:-2px}button.task:hover b{color:var(--link)}button.task .chev{opacity:.45;transition:transform .12s,opacity .12s}button.task:hover .chev{opacity:1;transform:translateX(2px)}
.task.h{position:sticky;top:0;z-index:3;min-height:0;height:34px;padding-block:0;background:var(--bg);border-top:1px solid var(--bl);color:var(--mut);font-weight:600}.task.h+.rows{border-top:0}
.mo{position:sticky;top:34px;z-index:2;margin:0;padding:6px 24px;font-size:12px;line-height:18px;font-weight:600;background:var(--mid);border-bottom:1px solid var(--bl)}.mo i{font-style:normal;font-weight:400;color:var(--mut);margin-left:8px}
.tt{display:grid;gap:4px;min-width:0}.tt b{font-size:14px;line-height:20px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tm,.ppl,.avs{display:flex;align-items:center;min-width:0}.tm{gap:10px}.ppl{gap:6px;color:var(--mut);font-size:12px}
.avs{gap:2px;flex:none}
.ty{flex:none;padding:1px 8px;border-radius:99px;font-size:11px;line-height:16px;font-weight:500;background:var(--track);color:var(--mut)}
.ty.review{background:var(--insb);color:var(--inst)}.ty.translation{background:var(--sel);color:var(--seltx)}.ty.automatic_translation,.ty.lqa_by_ai{background:#ece3fb;color:#5a34a6}:host([data-dark]) :is(.ty.automatic_translation,.ty.lqa_by_ai){background:#513d7d;color:#eadfff}
.lgs{display:flex;align-items:center;gap:10px;min-width:0;overflow:hidden}.lgs .fl{width:16px;margin-right:4px}.lgs i{font-style:normal;font-size:12px;line-height:18px;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:0 1 auto}.lgs .plus{color:var(--mut);flex:none}
.task small{display:block;font-size:12px;line-height:16px;color:var(--mut)}.chg{display:grid;gap:5px;justify-items:start}.when{white-space:nowrap;color:var(--mut)}.size,.when,.chg small{font-variant-numeric:tabular-nums}
.sk{display:block;width:100%;height:8px;border-radius:99px;background:var(--track);animation:sk 1.2s ease-in-out infinite alternate}.w60{width:60%}.w30{width:30%}@keyframes sk{to{opacity:.4}}
.pages:not(:last-child){padding-bottom:0}.ty.heavy{background:var(--warnb);color:var(--warnt)}
.help{padding:0;border:0;background:none;font:inherit;color:inherit;cursor:help;text-decoration:underline dotted;text-underline-offset:3px}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.when{position:relative}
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
@media (max-width:1000px){.r.k .num::before{content:attr(data-l);display:block;font-size:10px;line-height:13px;color:var(--mut)}dialog{width:100vw}.sum{grid-template-columns:1fr;gap:20px}.r{grid-template-columns:minmax(0,1fr) 28px 110px 54px 36px 36px}.r>.c{grid-column:1/-1;order:9}.rows.split .r{grid-template-columns:minmax(0,1fr) 28px 110px 54px 36px 36px}.rows.split .r>.c1{grid-column:1/2}.rows.split .r>.c2{grid-column:2/-1}.r.h{display:none}.task{grid-template-columns:minmax(0,1fr) 178px 40px 38px 14px;row-gap:6px}.task .size,.task.h{display:none}.task .lgs{order:1}.task .when{order:1;grid-column:2/-1}.task .when::before{content:"Closed "}.task .num::before{content:attr(data-l);display:block;font-size:10px;line-height:13px;color:var(--mut)}.mo{top:0}.task{scroll-margin-top:38px}.srch{width:100%;order:9}}
@media (max-width:560px){.task{grid-template-columns:minmax(0,1fr) 40px 38px 14px;gap:12px}.task .chg{display:none}.task .when{text-align:right}.task .when::before{content:none}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;
