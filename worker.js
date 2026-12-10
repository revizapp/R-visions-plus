export default {
  async fetch(request, env, ctx) {
    const origin = "https://joaquimtidjani.github.io";
    const headers = {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, OPTIONS","Vary":"Origin","Content-Type":"application/json; charset=utf-8"};
    const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
    const url=new URL(request.url);
    if(request.method!=="GET")return reply({error:{message:"Méthode non autorisée"}},405);
    if(url.pathname==="/")return reply({service:"Revisions Plus",configured:!!env.YOUTUBE_API_KEY});
    if(url.pathname!=="/search")return reply({error:{message:"Route inconnue"}},404);
    const q=(url.searchParams.get("q")||"").trim().replace(/\s+/g," ");
    if(q.length<2||q.length>120)return reply({error:{message:"Recherche : 2 à 120 caractères"}},400);
    if(!env.YOUTUBE_API_KEY)return reply({error:{message:"Clé YouTube non configurée sur Cloudflare"}},503);
    const cacheURL=new URL("/cache-search",url.origin);cacheURL.searchParams.set("q",q.toLowerCase());
    const cacheKey=new Request(cacheURL.toString());
    const cached=await caches.default.match(cacheKey);if(cached)return cached;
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