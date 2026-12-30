import fs from 'node:fs'
import {setTimeout as pause} from 'node:timers/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const now=Date.now(),day=86400000,slot=Math.floor(now/(day/4))
const date=t=>new Date(t+8*3600000).toISOString().slice(0,10)
const today=date(now),stamp=new Date(now+28800000).toISOString().slice(0,16).replace('T',' ')
let html=fs.readFileSync('index.html','utf8')
function block(id){
 const tag='<script id="'+id+'-data" type="application/json">'
 const start=html.indexOf(tag)
 if(start<0)throw Error(id)
 return html.slice(start+tag.length,html.indexOf('</script>',start))
}
const b=JSON.parse(block('integrated')),g=JSON.parse(block('global'))
const all=()=>[...b,...g.youtube,...g.devto,...g.github]
const tidy=s=>String(s??'').replaceAll(/[\x00-\x1f]/g,' ').trim().slice(0,500)
const titleKey=s=>tidy(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const titles=new Set(all().map(x=>titleKey(x.title)))
const known=new Set(all().map(x=>x.url))
let log={},fail=0,ok=0
function add(list,x){
 x.added=today
 list.unshift(x);titles.add(titleKey(x.title));known.add(x.url)
}
function recent(t,days=45){return t<=now&&t>=now-days*day}
async function request(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(14000),redirect:'error',headers:{'User-Agent':'DreamFeather-Tutorial-Index/1.0 (+https://hnzzsp.github.io/tutorial-integrated/)'}})
 if(!r.ok)throw Error('HTTP '+r.status)
 return r
}
async function attempt(label,fn){
 try{return await fn()}catch(e){fail++;console.warn(label,String(e.message).slice(0,90));return null}
}
async function bili(path){
 await pause(1000)
 const j=await (await request('https://api.bilibili.com/x/web-interface/'+path)).json()
 if(j.code!==0||!j.data)throw Error('Bilibili '+j.code)
 return j.data
}
async function cover(src,key){
 const u=new URL(src)
 if(!/^(i[0-9]+\.hdslb\.com|i\.ytimg\.com|opengraph\.githubassets\.com|media\d*\.dev\.to|dev-to-uploads\.s3\.amazonaws\.com)$/.test(u.hostname)||u.port||u.username||u.password)throw Error('unknown image host')
 u.protocol='https:'
 const r=await request(u),chunks=[]
 let len=0
 for await(const part of r.body){len+=part.length;if(len>5000000)throw Error('oversize');chunks.push(part)}
 const buf=Buffer.concat(chunks)
 if(len<3000)throw Error('short image')
 const name='covers/'+createHash('sha256').update(key).digest('hex').slice(0,24)+'.webp'
 const tmp=name+'.tmp'
 try{
 const res=spawnSync('ffmpeg',['-v','error','-xerror','-protocol_whitelist','pipe','-i','pipe:0','-frames:v','1','-vf',"scale='min(840,iw)':-2",'-quality','86','-f','webp','-y',tmp],{input:buf,timeout:20000})
 if(res.status!==0)throw Error('image decode')
 const out=fs.readFileSync(tmp)
 if(out.toString('ascii',8,12)!=='WEBP'||out.length<800||out.readUInt32LE(4)!==out.length-8)throw Error('invalid cover')
 fs.renameSync(tmp,name)
 }finally{fs.rmSync(tmp,{force:true})}
 return name
}
const subject=/AI|大模型|智能体|漫剧|短剧|剪映|分镜|配音|数字人|图生视频|文生视频|即梦|可灵|豆包|ComfyUI|OpenClaw|Claude|ChatGPT|DeepSeek|Stable Diffusion|Midjourney|Seedance|n8n|Codex|Agent/i
const lesson=/教程|全流程|保姆级|入门|实战|手把手|集全|全\d+集|从零|零基础|教学|工作流|部署|课程|系统课/
const spam=/骗局|自焚|月薪过万|等着失业|日赚|躺赚|暴富|保赚|破解|赌博|翻墙|搬运赚钱|免费领钱|引流脚本|代充|外挂|盗版/
function category(t){
 for(let [re,c] of [[/漫剧|短剧/,'漫剧短剧'],[/剪映|后期|剪辑/,'剪辑后期'],[/配音|语音|数字人/,'声音数字人'],[/绘画|图像|ComfyUI|生图|Midjourney/i,'图像设计'],[/视频|分镜|动画|可灵|即梦|Seedance/i,'视频生成']])if(re.test(t))return c
 return 'Agent工具'
}
const candidates=new Map()
const seeds=b.filter(v=>v.pageCount>1)
const paths=['popular?pn=1&ps=50',...Array.from({length:6},(_,i)=>'archive/related?bvid='+seeds[(slot*6+i)%seeds.length].bvid)]
const rate=v=>(v.stat.view+v.stat.favorite*6+v.stat.like*2)/Math.max(2,(now-v.pubdate*1000)/day)**.72
function eligible(v){
 return /^BV[a-zA-Z0-9]{10}$/.test(v.bvid)&&recent(v.pubdate*1000,60)&&v.duration>=300&&v.stat?.view>=3000&&subject.test(v.title)&&lesson.test(v.title)&&!spam.test(v.title)&&!titles.has(titleKey(v.title))&&!known.has('https://www.bilibili.com/video/'+v.bvid)
}
let bi=0
for(let path of paths){
 let res=await attempt('B站',()=>bili(path))
 let arr=res?.list||res
 if(!Array.isArray(arr)||!arr.length)continue
 ok++;bi++
 for(let v of arr)if(eligible(v))candidates.set(v.bvid,v)
}
let count=0;const authors=new Set(),categories=new Set()
for(let v of [...candidates.values()].sort((a,b)=>rate(b)-rate(a)).slice(0,8)){
 if(count>=3)break
 await attempt('分集',async()=>{
 const x=await bili('view?bvid='+v.bvid)
 if(x.bvid!==v.bvid||!eligible(x)||x.rights?.pay||x.state!==0||!x.pages?.length||x.pages.length>500)return
 let url='https://www.bilibili.com/video/'+x.bvid
 const pages=x.pages.map((p,i)=>({p:i+1,cid:Number(p.cid),part:tidy(p.part),dur:Number(p.duration),url:url+'?p='+(i+1)}))
 if(pages.some(p=>!p.cid||!p.part||!p.dur))return
 const s=x.stat,cat=category(x.title);if(authors.has(x.owner.mid)||categories.has(cat))return
 const row={bvid:x.bvid,title:tidy(x.title),author:tidy(x.owner.name),mid:x.owner.mid,desc:tidy(x.desc),duration:x.duration,play:s.view,like:s.like,coin:s.coin,favorite:s.favorite,share:s.share,danmaku:s.danmaku,date:date(x.pubdate*1000),cat,tags:[...new Set(x.title.match(new RegExp(subject.source,'gi'))||[])].slice(0,5),url,pages,pageCount:pages.length,score:Math.round(Math.sqrt(s.view)+Math.sqrt(s.favorite)*1.4+Math.sqrt(s.like)+Math.min(100,pages.length*2))}
 row.pic=await cover(x.pic,url)
 add(b,row);authors.add(x.owner.mid);categories.add(cat);count++
 })
}
log.bili={feeds:bi,eligible:candidates.size,added:count}
const english=/AI\b|LLM|GPT|agent|machine learning|deep learning|artificial intelligence|Claude|Codex|ComfyUI|n8n|generative|neural network|RAG\b|Gemini|LangChain|OpenClaw/i
const tutorial=/tutorial|course|guide|learn|how to|build|beginner|step.by.step|workshop|workflow|masterclass|hands.on|explained|入门|教程|实战|学习/i
const channels=[...new Set(g.youtube.map(x=>x.channelId).filter(x=>/^UC[\w-]{22}$/.test(x)))]
let yt=[],feeds=0
function field(s,k){return (s.split('<'+k+'>')[1]?.split('</'+k+'>')[0]||'').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'")}
for(let i=0;i<6;i++)await attempt('YouTube',async()=>{
 let channelId=channels[(slot*6+i)%channels.length]
 let xml=await (await request('https://www.youtube.com/feeds/videos.xml?channel_id='+channelId)).text()
 if(!xml.includes('<entry>'))throw Error('empty RSS')
 ok++;feeds++
 for(let e of xml.split('<entry>').slice(1)){
 let title=tidy(field(e,'title')),id=field(e,'yt:videoId'),views=Number(e.match(/statistics views="(\d+)"/)?.[1]),t=Date.parse(field(e,'published')),url='https://www.youtube.com/watch?v='+id
 if(!/^[\w-]{11}$/.test(id)||!recent(t)||!(views>=5000)||!english.test(title)||!tutorial.test(title)||known.has(url)||g.youtube.some(x=>x.id===id)||e.includes('/shorts/')||spam.test(title))continue
 yt.push({id,title,channelId,channel:tidy(field(e,'name')),views,publishedText:date(t),desc:tidy(field(e,'media:description')),url,cat:'AI 创作',kw:'AI',length:'',source:'YouTube'})
 }
})
let ny=0
for(let x of yt.sort((a,b)=>b.views-a.views).slice(0,5)){
 if(ny>=2)break
 if(!known.has(x.url)&&!titles.has(titleKey(x.title)))await attempt('视频封面',async()=>{x.thumb=await cover('https://i.ytimg.com/vi/'+x.id+'/hqdefault.jpg',x.url);add(g.youtube,x);ny++})
}
log.youtube={feeds,added:ny}
await attempt('Dev.to',async()=>{
 const items=await (await request('https://dev.to/api/articles?tag=ai&top=7&per_page=30')).json()
 if(!items.length)throw Error('empty articles')
 ok++;log.devto=0
 for(const a of items){
 if(!a.cover_image||!/^https:\/\/dev\.to\/[\w-]+\/[\w-]+$/.test(a.url)||known.has(a.url)||titles.has(titleKey(a.title))||!tutorial.test(a.title)||a.positive_reactions_count<10||a.reading_time_minutes<4||!recent(Date.parse(a.published_at),30))continue
 const image=await attempt('文章封面',()=>cover(a.cover_image,a.url))
 if(!image)continue
 add(g.devto,{id:a.id,title:tidy(a.title),author:tidy(a.user.name),url:a.url,cover:image,date:date(Date.parse(a.published_at)),likes:a.positive_reactions_count,readMin:a.reading_time_minutes,tags:a.tag_list.slice(0,4).map(tidy),desc:tidy(a.description),source:'Dev.to'})
 log.devto++;break
 }
})
await attempt('GitHub',async()=>{
 const j=await (await request('https://api.github.com/search/repositories?q='+encodeURIComponent('topic:tutorial topic:ai stars:>30')+'&sort=updated&per_page=30')).json()
 if(!j.items?.length)throw Error('empty repos')
 ok++;log.github=0
 for(let r of j.items.sort((a,b)=>b.stargazers_count-a.stargazers_count)){
 if(!/^[\w.-]+\/[\w.-]+$/.test(r.full_name)||!recent(Date.parse(r.pushed_at),30)||r.archived||r.fork||r.stargazers_count<100||known.has(r.html_url)||titles.has(titleKey(r.full_name))||spam.test(r.description))continue
 let url='https://github.com/'+r.full_name
 let image=await attempt('仓库封面',()=>cover('https://opengraph.githubassets.com/1/'+r.full_name,url))
 if(!image)continue
 add(g.github,{id:r.id,title:r.full_name,author:r.owner.login,url,cover:image,date:date(Date.parse(r.pushed_at)),stars:r.stargazers_count,language:tidy(r.language),tags:r.topics.slice(0,4).map(tidy),desc:tidy(r.description),source:'GitHub',cat:'AI 开发'})
 log.github++;break
 }
})
console.log(JSON.stringify({stamp,ok,fail,...log}))
if(!ok)throw Error('No working sources. Retaining previous site.')
// Keep the original archive, rotate only automatically collected entries.
const expired=[]
for(const [arr,limit] of [[b,450],[g.youtube,240],[g.github,120],[g.devto,120]]){
 let n=0
 for(let i=0;i<arr.length;){
  if(arr[i].added&&++n>limit){expired.push(...arr.splice(i,1))}else i++
 }
}
for(let x of all()){
 let p=x.pic||x.thumb||x.cover
 if(!/^covers\/[\w-]+\.(webp|jpg|jpeg|png)$/.test(p)||!fs.statSync(p).size)throw Error('Missing image')
}
for(let x of b)x.fresh=recent(Date.parse(x.date+'T00:00:00+08:00'),14)
for(let [key,data] of [['integrated',b],['global',g]])html=html.replace(block(key),()=>JSON.stringify(data).replaceAll('<','\\u003c'))
html=html.replace(/<!--checked-->.*?<!--end-->/,'<!--checked-->检查于 '+stamp+' · 北京时间<!--end-->')
fs.writeFileSync('index.html.tmp',html)
fs.renameSync('index.html.tmp','index.html')


for(const x of expired){
 const p=x.pic||x.thumb||x.cover
 if(/^covers\/[0-9a-f]{24}\.webp$/.test(p)&&!all().some(v=>(v.pic||v.thumb||v.cover)===p))fs.rmSync(p,{force:true})
}
