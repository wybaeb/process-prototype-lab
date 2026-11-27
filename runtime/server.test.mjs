import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createApp} from './server.mjs';

test('создание, запреты переходов, история и сохранение после перезапуска',async()=>{
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'process-lab-test-'));
 let app;
 const start=async()=>{app=createApp({dataDir});await new Promise(r=>app.listen(0,'127.0.0.1',r));return 'http://127.0.0.1:'+app.address().port};
 const stop=()=>new Promise(r=>app.close(r));
 try{
  let base=await start();
  const send=(url,method,data)=>fetch(base+url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  assert.equal((await send('/api/items','POST',{title:''})).status,422);
  let res=await send('/api/items','POST',{title:'Учебная заявка'});assert.equal(res.status,201);let item=await res.json();
  const route='/api/items/'+item.id;
  assert.equal((await send(route,'PATCH',{status:'done'})).status,422);
  assert.equal((await send(route,'PATCH',{status:'review'})).status,422);
  res=await send(route,'PATCH',{details:'Синтетическое описание',status:'review'});assert.equal(res.status,200);
  res=await send(route,'PATCH',{status:'done'});assert.equal(res.status,200);assert.equal((await res.json()).history.length,2);
  assert.equal((await fetch(base+route,{method:'PATCH',headers:{'Content-Type':'application/json',Origin:'https://example.org'},body:'{}'})).status,403);
  await stop();base=await start();
  const saved=await(await fetch(base+'/api/items')).json();assert.equal(saved.length,1);assert.equal(saved[0].status,'done');assert.equal(saved[0].history.length,2);
  assert.equal((await fetch(base+'/%2e%2e%2fREADME.md')).status,404);
 }finally{if(app?.listening)await stop();fs.rmSync(dataDir,{recursive:true,force:true})}
});
