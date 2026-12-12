const { chromium } = require('playwright');
const fs = require('fs');
const slides = [
 {t:'cover', kicker:'GOOGLE SEO UPDATE', h:'2026 <i>→</i> 2027', sub:'What changed in Google this year, and what to do about it in 2027.'},
 {t:'light', kicker:'THE SHORT VERSION', h:'2026 CHANGED GOOGLE FOR GOOD.', sub:'Here is what happened, and how to get found in 2027.', swipe:1},
 {t:'dark', big:'4+2', kicker:'UPDATES', h:'4 CORE UPDATES. 2 SPAM UPDATES.', sub:'More ranking shake-ups in one year than most businesses planned for.'},
 {t:'navy', big:'AI', kicker:'SEARCH', h:'AI OVERVIEWS NOW LEAD INTO AI MODE.', sub:'Searchers can go from a quick answer straight into a full AI conversation.'},
 {t:'dark', big:'25+', kicker:'YEARS', h:'THE BIGGEST SEARCH BOX REDESIGN IN 25+ YEARS.', sub:'The first thing people touch on Google looks and works differently now.'},
 {t:'navy', big:'FAQ', kicker:'RICH RESULTS', h:'FAQ RICH RESULTS ARE GONE.', sub:'If your page leaned on FAQ markup to stand out, that edge is gone. Plain, useful answers still matter.'},
 {t:'dark', big:'GBP', kicker:'LOCAL', h:'NEW GOOGLE BUSINESS PROFILE NAME RULES.', sub:'Canton and Cherokee County owners: check that your profile name matches your real business name.'},
 {t:'navy', big:'DATA', kicker:'SEARCH CONSOLE', h:'SEARCH CONSOLE NOW SHOWS AI OVERVIEW AND AI MODE DATA.', sub:'For the first time you can see how your pages show up inside AI answers.'},
 {t:'light', kicker:'WHAT TO EXPECT IN 2027', h:'WHERE SEARCH IS HEADED.', list:['More AI-first search','Search agents that act for the user','Brand and original data become ranking power','AI citations tracked like rankings']},
 {t:'cta', kicker:'BE THE SOURCE, NOT THE SUMMARY', h:'GET YOUR FREE SEO AND GROWTH AUDIT.', sub:'We will look at your site, your profile and how you show up in search, then tell you what to fix first.', url:'openheartmediaco.com', save:'Save this for your 2027 SEO plan'},
];
const css = `
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1350px;font-family:"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif;position:relative;overflow:hidden;color:#fff}
.dark{background:#0a1220}.navy{background:linear-gradient(160deg,#1a2e4f,#13233f 60%,#0a1220)}.cover{background:radial-gradient(circle at 85% 12%,#1a2e4f,#0a1220 60%)}.cta{background:#13233f}
.light{background:#f4f6fa;color:#0a1220}
.bar{position:absolute;left:0;top:0;width:100%;height:14px;background:#e22a24}
.logo{position:absolute;left:72px;top:64px;height:64px}
.num{position:absolute;right:72px;top:80px;font-size:28px;font-weight:700;letter-spacing:.12em;opacity:.55}
.body{position:absolute;left:72px;right:72px;top:210px;bottom:170px;display:flex;flex-direction:column;justify-content:center}
.kicker{color:#e22a24;font-weight:800;letter-spacing:.2em;font-size:30px;margin-bottom:28px}
.light .kicker{color:#e22a24}
h1{font-size:104px;line-height:.98;font-weight:900;letter-spacing:-.025em;text-transform:uppercase}
.cover h1{font-size:200px;line-height:.92}
h1 i{color:#e22a24;font-style:normal}
.big{font-size:330px;line-height:.85;font-weight:900;letter-spacing:-.05em;color:#e22a24;margin-bottom:24px}
.sub{font-size:44px;line-height:1.3;margin-top:40px;opacity:.85;max-width:900px}
ul{list-style:none;margin-top:44px}li{font-size:50px;font-weight:700;line-height:1.2;padding:26px 0 26px 70px;border-top:3px solid rgba(10,18,32,.15);position:relative}
li:before{content:"";position:absolute;left:0;top:44px;width:30px;height:30px;border-radius:50%;background:#3b82f6}
.url{margin-top:48px;display:inline-block;background:#e22a24;color:#fff;font-size:56px;font-weight:900;padding:26px 44px;border-radius:12px;letter-spacing:.01em}
.save{margin-top:36px;font-size:36px;font-weight:700;color:#3b82f6}
.foot{position:absolute;left:72px;right:72px;bottom:64px;display:flex;justify-content:space-between;font-size:28px;font-weight:700;letter-spacing:.08em;opacity:.6}
.swipe{position:absolute;right:72px;bottom:120px;font-size:34px;font-weight:800;color:#e22a24;letter-spacing:.1em}
`;
(async()=>{
 const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1080,height:1350}});
 for (let i=0;i<slides.length;i++){
  const s=slides[i]; const light=s.t==='light';
  const html=`<html><head><style>${css}</style></head><body class="${s.t}"><div class="bar"></div>
  <img class="logo" src="data:image/png;base64,${fs.readFileSync(light?'logo-navy.png':'logo-white.png').toString('base64')}">
  <div class="num">${String(i+1).padStart(2,'0')} / ${slides.length}</div>
  <div class="body"><div class="kicker">${s.kicker}</div>${s.big?`<div class="big">${s.big}</div>`:''}<h1>${s.h}</h1>
  ${s.sub?`<div class="sub">${s.sub}</div>`:''}${s.list?`<ul>${s.list.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
  ${s.url?`<div><span class="url">${s.url}</span></div><div class="save">${s.save}</div>`:''}</div>
  ${s.swipe||i==0?'<div class="swipe">SWIPE →</div>':''}
  <div class="foot"><span>OPEN HEART MEDIA</span><span>CANTON, GA</span></div></body></html>`;
  await p.setContent(html); await p.waitForTimeout(150);
  await p.screenshot({path:`slide-${String(i+1).padStart(2,'0')}.png`});
 }
 await b.close();
})();
