/* Place voting: votes/{uid} = {v:{placeId:'y'|'m'|'n'|''}}. Everyone writes only their own doc. */
const Votes=(()=>{
const V=[['y','','Yes'],['m','','Maybe'],['n','','No']];
const all=()=>[...Store.coll('votes')].map(([uid,d])=>({uid,v:d.v||{}}));
const tally=id=>{const t={y:0,m:0,n:0,who:{y:[],m:[],n:[]}};for(const x of all()){const k=x.v[id];if(t[k]!==undefined){t[k]++;t.who[k].push(x.uid)}}return t};
const mineV=id=>(Store.coll('votes').get(Store.me().uid)?.v||{})[id]||'';
const fav=id=>{const t=tally(id);return t.y>=3&&t.y>t.n*2};
function bar(id){const t=tally(id),m=mineV(id);return `<div class="votes" role="group" aria-label="Group vote">${V.map(([k,e,l])=>`<button type="button" data-vote="${id}" data-val="${k}" aria-pressed="${m===k}" aria-label="${l}: ${t[k]} votes${m===k?', your choice':''}">${l} ${t[k]}</button>`).join('')}${fav(id)?'<span class="chip good"><svg class="ic" style="width:13px;height:13px" aria-hidden="true"><use href="#i-star"/></svg>Group favourite</span>':''}${t.y?`<span class="crew">${t.who.y.slice(0,5).map(u=>{const i=Crew.byUid(u);return i===null?'':Crew.av(i)}).join('')}</span>`:''}</div>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-vote]');if(!b)return;const id=b.dataset.vote,next=mineV(id)===b.dataset.val?'':b.dataset.val;try{await Store.merge('votes',Store.me().uid,{v:{[id]:next}})}catch(err){b.title=err.message}});
Store.on('votes',()=>{try{renderCards();if(dialog.open)detail(currentPlace);dayRender()}catch{}});
return {bar,tally,fav,mine:mineV}
})();
