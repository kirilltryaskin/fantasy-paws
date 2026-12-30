'use strict';
importScripts('./offline-assets.js');
const root=self.registration.scope;
const store='agnes-offline:'+root;
const entries=new Map(self.offlineAssets.map(([file,integrity])=>{
  const url=new URL(file,root).href;
  return [url,{url,integrity,key:url+'?revision='+encodeURIComponent(integrity)}];
}));

// Distinct asset URLs bypass stale browser and CDN responses. Keep the
// current revision intact if even one new asset fails its integrity check.
async function install(){
  const cache=await caches.open(store);
  await Promise.all([...entries.values()].map(async ({url,key,integrity})=>{
    if(await cache.match(key))return;
    const response=await fetch(key,{integrity,cache:'no-store'});
    if(!response.ok)throw Error('Missing game file: '+url);
    await cache.put(key,response);
  }));
  await self.skipWaiting();
}
self.addEventListener('install',event=>event.waitUntil(install()));

async function activate(){
  const cache=await caches.open(store);
  const keep=new Set([...entries.values()].map(entry=>entry.key));
  for(const request of await cache.keys()){
    if(!keep.has(request.url))await cache.delete(request);
  }
  await self.clients.claim();
}
self.addEventListener('activate',event=>event.waitUntil(activate()));

// HTMLAudio seeks with single byte ranges even on the first play. Only the
// complete, verified file belongs in Cache Storage.
async function partial(hit,range){
  const match=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if(!match || (!match[1] && !match[2]))return hit;
  const file=await hit.blob();
  const start=match[1]?Number(match[1]):Math.max(0,file.size-Number(match[2]));
  const end=match[1] && match[2]?Math.min(Number(match[2]),file.size-1):file.size-1;
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+file.size}});
  return new Response(file.slice(start,end+1,file.type),{status:206,headers:{
    'Accept-Ranges':'bytes',
    'Content-Range':`bytes ${start}-${end}/${file.size}`,
    'Content-Length':String(end-start+1)
  }});
}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  url.hash='';
  url.search='';
  const entry=entries.get(url.href===root?root+'index.html':url.href);
  if(!entry)return;
  const range=request.headers.get('range');
  event.respondWith(caches.match(entry.key,{cacheName:store}).then(hit=>{
    if(!hit)return fetch(request);
    return range?partial(hit,range):hit;
  }));
});
