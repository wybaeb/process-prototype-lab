import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export function createApp({dataDir=path.resolve('data'),publicDir=path.resolve('public')}={}) {
  fs.mkdirSync(dataDir,{recursive:true});
  const file=path.join(dataDir,'items.json');
  let items=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[];
  const save=()=>{fs.writeFileSync(file+'.tmp',JSON.stringify(items,null,2));fs.renameSync(file+'.tmp',file)};
  const transitions={draft:['review'],review:['draft','done'],done:[]};
  return http.createServer(async(req,res)=>{
    const reply=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value))};
    try {
      const url=new URL(req.url,'http://localhost');
      if(req.method==='GET'&&url.pathname==='/api/health')return reply(200,{status:'ok'});
      if(req.method==='GET'&&url.pathname==='/api/items')return reply(200,items);
      if((req.method==='POST'&&url.pathname==='/api/items')||(req.method==='PATCH'&&url.pathname.startsWith('/api/items/'))){
        if(req.headers.origin&&!['http://127.0.0.1:'+req.socket.localPort,'http://localhost:'+req.socket.localPort].includes(req.headers.origin))return reply(403,{error:'Недопустимый источник запроса'});
        if(!(req.headers['content-type']||'').startsWith('application/json'))return reply(415,{error:'Ожидается application/json'});
        let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>16384)return reply(413,{error:'Слишком большой запрос'})}
        let data;try{data=JSON.parse(body)}catch{return reply(400,{error:'Некорректный JSON'})}
        if(!data||Array.isArray(data)||typeof data!=='object')return reply(400,{error:'Ожидается объект'});
        for(const key of Object.keys(data))if(!['title','details','status'].includes(key))return reply(400,{error:'Неизвестное поле: '+key});
        if(Object.values(data).some(x=>typeof x!=='string'||x.length>4000))return reply(400,{error:'Поля должны быть строками до 4000 символов'});
        if(req.method==='POST'){
          if(!data.title?.trim())return reply(422,{error:'Укажите название'});
          if(data.status&&data.status!=='draft')return reply(422,{error:'Новая заявка создаётся в черновике'});
          const item={id:randomUUID(),title:data.title.trim(),details:data.details||'',status:'draft',history:[]};items.push(item);save();return reply(201,item);
        }
        const item=items.find(x=>x.id===url.pathname.slice('/api/items/'.length));if(!item)return reply(404,{error:'Заявка не найдена'});
        const next={...item,...data};if(!next.title.trim())return reply(422,{error:'Укажите название'});
        if(data.status&&data.status!==item.status){
          if(!transitions[item.status].includes(data.status))return reply(422,{error:'Недопустимый переход'});
          if(data.status==='review'&&!next.details.trim())return reply(422,{error:'Перед отправкой заполните описание'});
          next.history=[...item.history,{from:item.status,to:data.status,at:new Date().toISOString()}];
        }
        Object.assign(item,next);save();return reply(200,item);
      }
      if(url.pathname.startsWith('/api/'))return reply(404,{error:'Маршрут не найден'});
      if(req.method!=='GET'&&req.method!=='HEAD')return reply(405,{error:'Метод не разрешён'});
      const requested=decodeURIComponent(url.pathname)==='/'?'index.html':decodeURIComponent(url.pathname).replace(/^\//,'');
      const target=path.resolve(publicDir,requested),root=path.resolve(publicDir)+path.sep;
      if(!target.startsWith(root)||!fs.existsSync(target)||!fs.statSync(target).isFile())return reply(404,{error:'Файл не найден'});
      if(!fs.realpathSync(target).startsWith(fs.realpathSync(publicDir)+path.sep))return reply(403,{error:'Доступ запрещён'});
      const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png'};
      res.writeHead(200,{'Content-Type':(mime[path.extname(target)]||'application/octet-stream')+'; charset=utf-8','X-Content-Type-Options':'nosniff'});
      res.end(req.method==='HEAD'?undefined:fs.readFileSync(target));
    }catch(error){reply(500,{error:'Ошибка сервера; проверьте доступ к папке данных'})}
  });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||3000);const server=createApp({dataDir:process.env.DATA_DIR?path.resolve(process.env.DATA_DIR):path.resolve('data')});
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Порт занят. Остановите предыдущий сервер или задайте другой PORT.':'Не удалось запустить сервер: '+e.code);process.exitCode=1});
 server.listen(port,'127.0.0.1',()=>console.log('Прототип: http://127.0.0.1:'+port));
}
