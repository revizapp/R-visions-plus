export default {
  async fetch(request, env, ctx) {
    const allowedOrigins = new Set(["https://joaquimtidjani.github.io","https://revizapp.github.io"]); const requestedOrigin = request.headers.get("Origin"); const origin = allowedOrigins.has(requestedOrigin) ? requestedOrigin : "https://revizapp.github.io";
    const headers = {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin","Content-Type":"application/json; charset=utf-8"};
    const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
    const url=new URL(request.url);
    if(url.pathname==="/access" && request.method==="POST"){
      const privateReply=(data,status)=>new Response(JSON.stringify(data),{status,headers:{...headers,"Cache-Control":"no-store"}});
      if(!allowedOrigins.has(requestedOrigin))return privateReply({ok:false},403);
      if(!env.CHEAT_ACCESS_CODE)return privateReply({ok:false},503);
      try{
        if(Number(request.headers.get("Content-Length")||0)>2048)return privateReply({ok:false},413);
        const raw=await request.text();if(raw.length>2048)return privateReply({ok:false},413);
        const {code,token}=JSON.parse(raw);
        const encToken=new TextEncoder();
        const key=await crypto.subtle.importKey("raw",encToken.encode(env.CHEAT_ACCESS_CODE),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
        const hex=buf=>Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,"0")).join("");
        if(typeof token==="string"){
          const match=/^([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(token);
          if(!match)return privateReply({ok:false},403);
          const signature=Uint8Array.from(match[2].match(/../g),v=>parseInt(v,16));
          const valid=await crypto.subtle.verify("HMAC",key,signature,encToken.encode("rp-access-v1:"+match[1]));
          return privateReply({ok:valid},valid?200:403);
        }
        if(typeof code!=="string"||code.length>128)return privateReply({ok:false},400);
        const enc=new TextEncoder();const a=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(code))),b=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(env.CHEAT_ACCESS_CODE)));
        let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
        if(diff!==0)return privateReply({ok:false},403);
        const nonce=hex(crypto.getRandomValues(new Uint8Array(16)));
        const signature=hex(await crypto.subtle.sign("HMAC",key,encToken.encode("rp-access-v1:"+nonce)));
        return privateReply({ok:true,token:nonce+"."+signature},200);
      }catch{return privateReply({ok:false},400);}
    }
    if(request.method!=="GET")return reply({error:{message:"Méthode non autorisée"}},405);
    if(url.pathname==="/")return reply({service:"Revisions Plus",configured:!!env.YOUTUBE_API_KEY,revision:"revizapp-origin-v2"});
    if(url.pathname!=="/search")return reply({error:{message:"Route inconnue"}},404);
    const q=(url.searchParams.get("q")||"").trim().replace(/\s+/g," ");
    if(q.length<2||q.length>120)return reply({error:{message:"Recherche : 2 à 120 caractères"}},400);
    if(!env.YOUTUBE_API_KEY)return reply({error:{message:"Clé YouTube non configurée sur Cloudflare"}},503);
    const cacheURL=new URL("/cache-search",url.origin);cacheURL.searchParams.set("q",q.toLowerCase());
    const cacheKey=new Request(cacheURL.toString());
    const cached=await caches.default.match(cacheKey);if(cached){const h=new Headers(cached.headers);for(const [k,v] of Object.entries(headers))h.set(k,v);return new Response(cached.body,{status:cached.status,headers:h});}
    try{
      const params=new URLSearchParams({part:"snippet",type:"video",videoCategoryId:"10",videoEmbeddable:"true",maxResults:"12",q,key:env.YOUTUBE_API_KEY});
      const r=await fetch("https://www.googleapis.com/youtube/v3/search?"+params);
      const data=await r.json();
      if(!r.ok)return reply({error:{message:r.status===403?"YouTube : quota ou autorisation à vérifier":"YouTube : erreur "+r.status}},r.status);
      const response=new Response(JSON.stringify({items:data.items||[]}),{headers:{...headers,"Cache-Control":"public, max-age=3600"}});
      ctx.waitUntil(caches.default.put(cacheKey,response.clone()));
      return response;
    }catch{return reply({error:{message:"Service YouTube indisponible"}},502);}
  }
};