(()=>{
"use strict";
const NS="http://www.w3.org/1998/Math/MathML";
const supMap={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","⁺":"+","⁻":"−","ⁿ":"n","⁽":"(","⁾":")"};
const subMap={"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9","ₐ":"a","ₑ":"e","ᵢ":"i","ₙ":"n","ₓ":"x"};
const supers="[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ⁽⁾]+",subs="[₀₁₂₃₄₅₆₇₈₉ₐₑᵢₙₓ]+";
const node=(tag,value)=>{const n=document.createElementNS(NS,tag);if(value!==undefined)n.textContent=value;return n};
const row=(...children)=>{let n=node("mrow");n.append(...children);return n};
const wrap=(tag,...children)=>{let n=node(tag);n.append(...children);return n};
const num=v=>node("mn",v),mi=v=>node("mi",v),op=v=>node("mo",v);
function balanceEnd(str,start){let depth=0;for(let i=start;i<str.length;i++){if(str[i]==="("||str[i]==="{")depth++;else if(str[i]===")"||str[i]==="}"){if(--depth===0)return i+1}}return start}
function ungroup(s){s=s.trim();return s[0]==="("&&balanceEnd(s,0)===s.length?s.slice(1,-1):s}
function tokens(s){let out=[],i=0;while(i<s.length){let c=s[i];if(/\s/.test(c)){i++;continue}let rem=s.slice(i),m;
if(c==="("||c==="{"){let end=balanceEnd(s,i);if(end>i){out.push(row(op(c==="{"?"(":c),expr(s.slice(i+1,end-1)),op(c==="{"?")":")")));i=end;continue}}
if(c==="√"){let j=i+1;while(/\s/.test(s[j]||"")&&j<s.length)j++;let end=s[j]==="("?balanceEnd(s,j):j+(s.slice(j).match(/^(?:\d+(?:[.,]\d+)?|[a-zA-Zα-ω])/u)?.[0].length||0);if(end>j){out.push(wrap("msqrt",expr(ungroup(s.slice(j,end)))));i=end;continue}}
if(c==="½"){out.push(wrap("mfrac",num("1"),num("2")));i++;continue}
if(c==="^"&&out.length){let j=i+1,end=s[j]==="("||s[j]==="{"?balanceEnd(s,j):j+(s.slice(j).match(/^[+−-]?(?:\d+|[a-zA-Zα-ω])/u)?.[0].length||0);if(end>j){let pow=s.slice(j,end);if(pow[0]==="{"||pow[0]==="(")pow=pow.slice(1,-1);out.push(wrap("msup",out.pop(),expr(pow)));i=end;continue}}
if((m=rem.match(new RegExp("^"+supers)))&&out.length){out.push(wrap("msup",out.pop(),expr([...m[0]].map(x=>supMap[x]).join(""))));i+=m[0].length;continue}
if((m=rem.match(new RegExp("^"+subs)))&&out.length){out.push(wrap("msub",out.pop(),expr([...m[0]].map(x=>subMap[x]).join(""))));i+=m[0].length;continue}
if((m=rem.match(/^(?:E[cmp])\b/))){out.push(wrap("msub",mi("E"),mi(m[0][1])));i+=2;continue}
if((m=rem.match(/^\d+(?:[.,]\d+)?/))){out.push(num(m[0]));i+=m[0].length;continue}
if((m=rem.match(/^(?:sin|cos|tan|lim|ln|log)(?![A-Za-z])/))){let n=mi(m[0]);n.setAttribute("mathvariant","normal");out.push(n);i+=m[0].length;continue}
if(/[a-zA-Zα-ωΑ-Ω]/u.test(c)){out.push(mi(c));i++;continue}
out.push(op(c));i++}
return row(...out)}
function expr(s){s=String(s).trim();let depth=0;for(let i=0;i<s.length;i++){if(s[i]==="("||s[i]==="{")depth++;else if(s[i]===")"||s[i]==="}")depth--;else if(depth===0&&"=≈→≤≥≠".includes(s[i]))return row(expr(s.slice(0,i)),op(s[i]),expr(s.slice(i+1)))}depth=0;for(let i=0;i<s.length;i++){if(s[i]==="("||s[i]==="{")depth++;else if(s[i]===")"||s[i]==="}")depth--;else if(depth===0&&i>0&&"+−-".includes(s[i])&&!/[^(]*\^$/.test(s.slice(0,i)))return row(expr(s.slice(0,i)),op(s[i]),expr(s.slice(i+1)))}depth=0;for(let i=0;i<s.length;i++){if(s[i]==="("||s[i]==="{")depth++;else if(s[i]===")"||s[i]==="}")depth--;else if(s[i]==="/"&&depth===0)return wrap("mfrac",expr(ungroup(s.slice(0,i))),expr(ungroup(s.slice(i+1))))}return tokens(s)}
function math(n){let m=node("math");m.setAttribute("display","inline");m.append(n);return m}
const group0="\\([^()\\n]*\\)",group1="\\((?:[^()\\n]|"+group0+")*\\)",group2="\\((?:[^()\\n]|"+group1+")*\\)";
const exponent="(?:\\^(?:[+−-]?[0-9]+|[a-zA-Z]|"+group1+"|\\{[^{}]+\\})|"+supers+")?";
const atom="(?:[0-9]+(?:[.,][0-9]+)?|(?:sin|cos|tan|ln|log|[a-zA-Z]′?)"+group2+"|"+group2+"|[a-zA-Zα-ωΑ-Ω]|√(?:[a-zA-Z0-9]|"+group2+"))"+exponent;
const factor="(?:[−-]?"+atom+"){1,16}";
const frac=new RegExp("(?<![\\p{L}\\p{N}])("+factor+")\\s*\\/\\s*("+factor+")(?![\\p{L}\\p{N}])","gu");
const limit=/\blim\s+([^\n;:!?]+?)\s+quand\s+([a-zA-Z])\s*→\s*([+−-]?(?:∞|\d+(?:[.,]\d+)?|[a-zA-Z])[⁺⁻]?)/g;
const simple=new RegExp("(?<![\\p{L}\\p{N}])(?:(?:\\d+(?:[.,]\\d+)?)?[a-zA-Z]{1,4}\\^(?:[+−-]?\\d+|[a-zA-Z]|"+group1+"|\\{[^{}]+\\})|(?:\\d+(?:[.,]\\d+)?)?[a-zA-Z]{1,4}"+supers+"|[0-9]+"+supers+"|[a-zA-Z]"+subs+"|√(?:"+group2+"|[0-9]+|[a-zA-Z])|E[cmp](?![\\p{L}])|½(?:[a-zA-Z]{1,4}"+exponent+")?)(?![\\p{L}])","gu");
function formatPlain(s,el){let matches=[];for(let m of s.matchAll(/\\\(([\s\S]+?)\\\)/g)){matches.push({i:m.index,len:m[0].length,priority:-1,render:()=>{let lm=m[1].match(/^lim\s+(.+?)\s+quand\s+([a-zA-Z])\s*→\s*(.+)$/);return math(lm?row(wrap("munder",mi("lim"),expr(lm[2]+"→"+lm[3])),expr(lm[1])):expr(m[1]))}})}for(let m of s.matchAll(limit))matches.push({i:m.index,len:m[0].length,priority:0,render:()=>math(row(wrap("munder",mi("lim"),expr(m[2]+"→"+m[3])),expr(m[1])))});
for(let m of s.matchAll(frac)){if(/^(?:m|km)\/(?:s|h)(?:²)?$/.test(m[0]))continue;if(/[A-Za-z]{4,}/.test(m[0].replace(/sin|cos|tan|log|lim/g,"")))continue;matches.push({i:m.index,len:m[0].length,priority:1,render:()=>math(wrap("mfrac",expr(ungroup(m[1])),expr(ungroup(m[2]))))})}
for(let m of s.matchAll(simple))matches.push({i:m.index,len:m[0].length,priority:2,render:()=>math(expr(m[0]))});
matches.sort((a,b)=>a.i-b.i||a.priority-b.priority||b.len-a.len);let pos=0;for(let x of matches){if(x.i<pos)continue;if(x.i>pos)el.append(document.createTextNode(s.slice(pos,x.i)));el.append(x.render());pos=x.i+x.len}if(pos<s.length)el.append(document.createTextNode(s.slice(pos)));}
window.revizMathText=(el,value)=>{let s=String(value??"");el.replaceChildren();formatPlain(s,el);return el};
window.revizMathApply=(root)=>{for(let el of root.querySelectorAll(".question,.answer,.course,.opt")){if(el.childElementCount>0)continue;let s=el.textContent;if(el.dataset.rpMath===s)continue;if(!s||!/[\/^√²³⁴⁵⁶⁷⁸⁹⁰¹ⁿ₀₁₂₃½]|(?:\bE[cmp]\b)|(?:\blim\b)/.test(s))continue;el.dataset.rpMath=s;window.revizMathText(el,s)}};
window.revizFeedback=(q,ok,choice)=>{const box=document.createElement("section");box.className="answer rp-feedback "+(ok===false?"rp-feedback-wrong":ok===true?"rp-feedback-right":"");box.setAttribute("aria-live","polite");const add=(tag,text,cls)=>{let n=document.createElement(tag);if(cls)n.className=cls;window.revizMathText(n,text);box.append(n);return n};add("strong",ok===false?"✗ Mauvaise réponse":ok===true?"✓ Bonne réponse":"Corrigé");if(ok===false&&choice!=null)add("p","Ta réponse : "+choice,"rp-feedback-text");let correct=q.o?.[0]??q.r??"";if(correct)add("p","Réponse correcte : "+correct,"rp-feedback-text");let explanation=String(q.e??"").trim();if(explanation&&explanation!==correct&&!/^Voir le cours du thème\.?$/.test(explanation)){add("strong","Explication");add("p",explanation,"rp-feedback-text")}else if(q.o){add("strong","Explication");add("p",explanation===correct?"La réponse ci-dessus correspond à la définition ou au résultat attendu.":("Aucune explication détaillée n’est disponible pour cette question."+(q.topic?" Notion à revoir : "+q.topic+".":"")),"rp-feedback-text")}return box};
const style=document.createElement("style");style.textContent=".question math,.answer math,.course math,.opt math{font-size:1.12em;vertical-align:middle;margin:0 .1em;white-space:nowrap;max-width:100%}.question,.answer,.course,.opt{line-height:1.75;overflow-wrap:anywhere}.opt{min-height:44px}.rp-feedback{border-inline-start:4px solid #7165c5}.rp-feedback-wrong{border-inline-start-color:#c34b4b}.rp-feedback-right{border-inline-start-color:#32915b}.rp-feedback p{margin:6px 0 10px;white-space:pre-wrap}.rp-feedback strong{display:block}.rp-feedback math{max-width:none;white-space:nowrap}.rp-feedback-text{overflow-x:auto}";document.head.append(style);
const root=document.getElementById("app");if(root){let queued=false;const render=()=>{queued=false;window.revizMathApply(root)};new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(render)}}).observe(root,{childList:true,subtree:true});render()}
})();