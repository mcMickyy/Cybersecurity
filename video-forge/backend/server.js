const http = require("node:http");
const API = "https://api.aitunnel.ru/v1";
const MODELS = "https://api.aitunnel.ru/public/aitunnel/models/videos";
const PORT = process.env.PORT || 10000;
const ALLOWED = process.env.ALLOWED_ORIGIN || "*";
function send(res,status,body,headers={}) {
  res.writeHead(status,{"Access-Control-Allow-Origin":ALLOWED,"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type","Cache-Control":"no-store",...headers});
  if (Buffer.isBuffer(body) || typeof body === "string") return res.end(body);
  res.end(JSON.stringify(body));
}
const server = http.createServer(async(req,res)=>{
  if(req.method==="OPTIONS") return send(res,204,"");
  const url = new URL(req.url,"http://localhost");
  if(url.pathname==="/healthz") return send(res,200,{ok:true});
  if(url.pathname==="/api/models" && req.method==="GET"){
    try { const r=await fetch(MODELS); return send(res,r.status,Buffer.from(await r.arrayBuffer()),{"Content-Type":r.headers.get("content-type")||"application/json","Cache-Control":"public, max-age=300"}); }
    catch(e){return send(res,502,{error:"Не удалось получить список моделей"});}
  }
  const m=url.pathname.match(/^\/api\/videos(?:\/([^/]+)(\/content)?)?$/);
  if(!m) return send(res,404,{error:"Not found"});
  if(!process.env.AITUNNEL_API_KEY) return send(res,503,{error:"Сервер ожидает настройки AITUNNEL_API_KEY в Render Environment."});
  if(!["GET","POST"].includes(req.method)) return send(res,405,{error:"Method not allowed"});
  const path=m[1]?"/videos/"+encodeURIComponent(m[1])+(m[2]||""):"/videos";
  const target=new URL(API+path);
  for(const [k,v] of url.searchParams) target.searchParams.set(k,v);
  try{
    const headers={"Authorization":"Bearer "+process.env.AITUNNEL_API_KEY};
    let body;
    if(req.method==="POST"){
      headers["Content-Type"]="application/json";
      const chunks=[];for await(const c of req)chunks.push(c);body=Buffer.concat(chunks);
      if(body.length>12*1024*1024)return send(res,413,{error:"Request too large"});
    }
    const upstream=await fetch(target,{method:req.method,headers,body,redirect:"follow"});
    const data=Buffer.from(await upstream.arrayBuffer());
    return send(res,upstream.status,data,{"Content-Type":upstream.headers.get("content-type")||"application/octet-stream","Content-Disposition":upstream.headers.get("content-disposition")||"inline"});
  }catch(e){return send(res,502,{error:"Ошибка соединения с AITUNNEL"});}
});
server.listen(PORT,"0.0.0.0",()=>console.log("VideoForge API listening on "+PORT));
