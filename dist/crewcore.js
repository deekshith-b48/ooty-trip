/* Traveller identity helpers shared by every module. Claims map a signed-in account to traveller slot 0-4. */
const esc2=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const Crew=(()=>{
const EMOJI=['🦊','🐼','🐯','🐸','🦉'],COL=['#c9d3c4','#d8cfb8','#c3d0d6','#d9c9c0','#cfc9d9'],ROLES=['Driver','Navigator','Treasurer','Playlist boss','Photographer','Snack captain','Chill one'],PICKS=['🦊','🐼','🐯','🐸','🦉','🐻','🦁','🐨','🐧','🦄','🐙','🌻','🚗','☕','🎧','📸'];
const names=()=>window.Ledger?Ledger.db.names:(Store.names()||['Traveller 1','Traveller 2','Traveller 3','Traveller 4','Traveller 5']);
const all=()=>[...Store.coll('claims')].map(([uid,c])=>({uid,...c}));
const mine=()=>all().find(c=>c.uid===Store.me().uid);
const meIdx=()=>{const m=mine();return m&&Number.isInteger(m.t)?m.t:null};
const byT=t=>all().filter(c=>c.t===t).sort((a,b)=>(a.at||0)-(b.at||0))[0];
// Shared data is untrusted: only a small base64 JPEG may reach an <img src>.
const safePhoto=u=>typeof u==='string'&&u.length<=16000&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/.test(u)?u:'';
const isPlanner=t=>{const c=byT(t);return !!c&&c.uid===Store.planner()};
const emoji=t=>byT(t)?.emoji||EMOJI[t];
const mark=t=>{const e=byT(t)?.emoji;if(e&&!EMOJI.includes(e))return e;const n=String(names()[t]||'').trim();const m=n.match(/^Traveller (\d)/);return m?m[1]:(n[0]||'?').toUpperCase()};
const av=(t,cls='')=>safePhoto(byT(t)?.photo)?`<span class="av ${cls}" style="--c:${COL[t]}" aria-hidden="true"><img src="${byT(t).photo}" alt=""></span>`:`<span class="av ${cls}" style="--c:${COL[t]}" aria-hidden="true">${esc2(mark(t))}</span>`;
const who=t=>av(t)+'<span>'+esc2(names()[t])+'</span>';
const byUid=uid=>{const c=all().find(x=>x.uid===uid);return c&&Number.isInteger(c.t)?c.t:null};
return {EMOJI,COL,ROLES,PICKS,names,all,mine,meIdx,byT,emoji,av,who,byUid,safePhoto,isPlanner}
})();
