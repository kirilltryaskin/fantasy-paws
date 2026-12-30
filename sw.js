'use strict';
importScripts('./offline-assets.js');
const root=self.registration.scope;
const store='agnes-offline:'+root;
const entries=new Map(self.offlineAssets.map(([file,integrity])=>{
  const url=new URL(file,root).href;
  return [url,{url,integrity,key:url+'?revision='+encodeURIComponent(integrity)}];
}));

// A changed file gets its own key. The active game keeps using the old keys
// until every new file has arrived and all tabs using the old game close.
async function install(){
  const cache=await caches.open(store);
  await Promise.all([...entries.values()].map(async ({url,key,integrity})=>{
    if(await cache.match(key))return;
    const response=await fetch(url,{integrity,cache:'no-cache'});
    if(!response.ok)throw Error('Missing game file: '+url);
    await cache.put(key,response);
  }));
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

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.headers.has('range'))return;
  const url=new URL(request.url);
  url.hash='';
  url.search='';
  const entry=entries.get(url.href===root?root+'index.html':url.href);
  if(!entry)return;
  event.respondWith(caches.match(entry.key,{cacheName:store}).then(hit=>hit || fetch(request)));
});
