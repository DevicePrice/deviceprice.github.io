const OWNER = "DevicePrice";
const REPO = "deviceprice.github.io";
const BRANCH = "main";
const ALLOWED_ORIGIN = "https://deviceprice.github.io";

function cors(origin) {
  if (origin !== ALLOWED_ORIGIN) return {};
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
function json(data,status=200,origin="") {
  return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8",...cors(origin)}});
}
async function hmac(secret,message) {
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(message));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
async function makeToken(env) {
  const payload=btoa(JSON.stringify({exp:Date.now()+8*60*60*1000,nonce:crypto.randomUUID()})).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  return payload+"."+await hmac(env.SESSION_SECRET,payload);
}
async function validToken(request,env) {
  const token=(request.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
  const [payload,sig]=token.split(".");
  if(!payload||!sig||sig!==await hmac(env.SESSION_SECRET,payload))return false;
  try {const p=JSON.parse(atob(payload.replace(/-/g,"+").replace(/_/g,"/")));return p.exp>Date.now()}catch{return false}
}
async function gh(env,path,options={}) {
  const url="https://api.github.com/repos/"+OWNER+"/"+REPO+"/contents/"+path;
  const r=await fetch(url,{...options,headers:{
    "Accept":"application/vnd.github+json",
    "Authorization":"Bearer "+env.GITHUB_TOKEN,
    "X-GitHub-Api-Version":"2022-11-28",
    "User-Agent":"DevicePrice-Admin-Worker",
    ...(options.headers||{})
  }});
  const data=await r.json().catch(()=>({}));
  if(!r.ok){const err=new Error(data.message||("GitHub API returned "+r.status));err.status=r.status;throw err}
  return data;
}
function decodeContent(s){return decodeURIComponent(escape(atob(s.replace(/\n/g,""))))}
function encodeContent(s){const bytes=new TextEncoder().encode(s);let binary="";for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(binary)}
function getTitle(content,path){
  const m=content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if(m){const t=m[1].match(/^title:\s*(.*)$/m);if(t)return t[1].replace(/^["']|["']$/g,"")}
  return path.split("/").pop().replace(/^\d{4}-\d{2}-\d{2}-/,"").replace(/\.md$/,"").replace(/-/g," ");
}
async function handle(request,env) {
  const origin=request.headers.get("Origin")||"";
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors(origin)});
  const url=new URL(request.url),path=url.pathname;
  if(origin && origin!==ALLOWED_ORIGIN)return json({error:"Origin not allowed"},403,origin);
  try {
    if(path==="/api/login"&&request.method==="POST"){
      const body=await request.json();
      if(body.username!==env.ADMIN_USERNAME||body.password!==env.ADMIN_PASSWORD)return json({error:"Incorrect username or password"},401,origin);
      return json({token:await makeToken(env),expiresIn:28800},200,origin);
    }
    if(!await validToken(request,env))return json({error:"Please sign in again."},401,origin);
    if(path==="/api/posts"&&request.method==="GET"){
      const files=await gh(env,"_posts?ref="+BRANCH);
      const posts=files.filter(f=>f.type==="file"&&f.name.endsWith(".md")).map(f=>({path:f.path,title:f.name,date:(f.name.match(/^\d{4}-\d{2}-\d{2}/)||[])[0]||""}));
      const detailed=await Promise.all(posts.map(async p=>{try{const f=await gh(env,p.path+"?ref="+BRANCH);const content=decodeContent(f.content);return {...p,title:getTitle(content,p.path)}}catch{return p}}));
      detailed.sort((a,b)=>b.path.localeCompare(a.path));
      return json({posts:detailed},200,origin);
    }
    if(path==="/api/post"&&request.method==="GET"){
      const filePath=url.searchParams.get("path")||"";
      if(!/^_posts\/\d{4}-\d{2}-\d{2}-[A-Za-z0-9._-]+\.md$/.test(filePath))return json({error:"Invalid post path"},400,origin);
      const f=await gh(env,filePath+"?ref="+BRANCH);
      return json({path:f.path,sha:f.sha,content:decodeContent(f.content)},200,origin);
    }
    if(path==="/api/post"&&(request.method==="POST"||request.method==="PUT")){
      const body=await request.json(),newPath=body.path||"",content=body.content||"";
      if(!/^_posts\/\d{4}-\d{2}-\d{2}-[A-Za-z0-9._-]+\.md$/.test(newPath))return json({error:"Invalid post filename"},400,origin);
      if(!content.startsWith("---\n")||!/^layout:\s*post\s*$/m.test(content))return json({error:"Post must include Jekyll front matter with layout: post"},400,origin);
      if(request.method==="POST"){
        await gh(env,newPath,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Create post: "+getTitle(content,newPath),content:encodeContent(content),branch:BRANCH})});
        return json({path:newPath},201,origin);
      }
      const oldPath=body.oldPath||newPath,sha=body.sha;
      if(!/^_posts\/\d{4}-\d{2}-\d{2}-[A-Za-z0-9._-]+\.md$/.test(oldPath)||!sha)return json({error:"Missing existing post path or SHA"},400,origin);
      if(oldPath!==newPath){
        await gh(env,oldPath,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Rename post: "+getTitle(content,newPath),sha,branch:BRANCH})});
        await gh(env,newPath,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Save post: "+getTitle(content,newPath),content:encodeContent(content),branch:BRANCH})});
      }else{
        await gh(env,newPath,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Update post: "+getTitle(content,newPath),sha,content:encodeContent(content),branch:BRANCH})});
      }
      return json({path:newPath},200,origin);
    }
    if(path==="/api/post"&&request.method==="DELETE"){
      const body=await request.json(),filePath=body.path||"";
      if(!/^_posts\/\d{4}-\d{2}-\d{2}-[A-Za-z0-9._-]+\.md$/.test(filePath)||!body.sha)return json({error:"Invalid post path or missing SHA"},400,origin);
      await gh(env,filePath,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Delete post: "+filePath,sha:body.sha,branch:BRANCH})});
      return json({deleted:filePath},200,origin);
    }
    if(path==="/api/image"&&request.method==="POST"){
      const body=await request.json(),filePath=body.path||"",content=body.content||"";
      if(!/^assets\/uploads\/\d{4}\/\d{2}\/[A-Za-z0-9._-]+\.(jpg|png|webp|gif)$/.test(filePath))return json({error:"Invalid image path"},400,origin);
      if(!/^[A-Za-z0-9+/=]+$/.test(content)||content.length>7_000_000)return json({error:"Invalid or oversized image"},400,origin);
      let sha;
      try{const old=await gh(env,filePath+"?ref="+BRANCH);sha=old.sha}catch(e){if(e.status!==404)throw e}
      const result=await gh(env,filePath,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Upload post image: "+filePath.split("/").pop(),content,branch:BRANCH,...(sha?{sha}:{})})});
      return json({path:result.content.path},201,origin);
    }
    return json({error:"Not found"},404,origin);
  } catch(e) {
    return json({error:e.message||"Server error"},e.status||500,origin);
  }
}
export default {fetch:handle};
