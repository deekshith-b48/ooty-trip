// Navigation links, day legs, the next stop and list ordering.
const assert=require('assert'),N=require('../dist/nav.js');
assert(N.go('Sim\u2019s Park, Coonoor').includes('dir_action=navigate&destination=Sim%E2%80%99s%20Park%2C%20Coonoor'));
assert(!N.go('x').includes('origin='));
assert(N.near('petrol pump').endsWith('query=petrol%20pump%20near%20me'));
const L=N.legs(['a','b','c','d','e','f','g','h','i']);
assert.deepEqual(L.map(l=>[l.from,l.to]),[[1,4],[5,8],[9,9]]);
assert(L[0].url.includes('destination=d&waypoints=a%7Cb%7Cc'));assert(!L[2].url.includes('waypoints'));
const dates=['2026-12-25','2026-12-26','2026-12-27'],t=s=>+new Date(s+'+05:30');
const S=[{name:'B',day:1,time:'09:00',tags:[],at:[11.4,76.7]},{name:'A',day:0,time:'05:30',tags:['must'],at:[12.5,77]},{name:'C',day:null,tags:['must'],at:null}];
assert.equal(N.next(S,dates,t('2026-12-23T12:00:00')).name,'A');
assert.equal(N.next(S,dates,t('2026-12-25T06:00:00')).name,'A');
assert.equal(N.next(S,dates,t('2026-12-25T06:30:00')).name,'B');
assert.equal(N.next(S,dates,t('2026-12-28T00:00:00')),null);
assert.equal(N.next([{...S[1],status:'done'},S[0]],dates,t('2026-12-23T12:00:00')).name,'B');
const names=(how,from)=>N.sort(S,how,from).map(p=>p.name).join('');
assert.equal(names('plan'),'ABC');assert.equal(names('near',[11.4,76.7]),'BAC');assert.equal(names('must'),'ACB');assert.equal(names('az'),'ABC');
console.log('PASS map navigation');
