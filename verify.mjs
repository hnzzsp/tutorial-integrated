import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {Script} from 'node:vm'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const html=fs.readFileSync('index.html','utf8')
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1])
const [b,g]=[...html.matchAll(/type="application\/json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]))
assert(b.length>=140&&g.youtube.length>=140&&g.github.length>=39&&g.devto.length>=3)
const seen=new Set(),files=new Set()
for(const x of [...b,...g.youtube,...g.github,...g.devto]){
 assert(x.title&&!seen.has(x.url));seen.add(x.url)
 assert(/^https:\/\/(?:www\.bilibili\.com|www\.youtube\.com|github\.com|dev\.to|youtu\.be)\//.test(x.url))
 const p=x.pic||x.thumb||x.cover
 assert(/^covers\/[\w-]+\.(webp|png|jpeg|jpg)$/.test(p)&&fs.statSync(p).size>750)
 if(x.added){const bytes=fs.readFileSync(p);assert.equal(bytes.readUInt32LE(4),bytes.length-8)}
 files.add(p)
 if(x.bvid){
 assert(x.pages.length&&x.pageCount===x.pages.length&&Number.isFinite(x.score))
 for(let [i,v] of x.pages.entries())assert(v.url===x.url+'?p='+(i+1)||v.url===x.url&&i===0)
 }
}
console.log('Validated',seen.size,'resources,',files.size,'covers,',b.length,'Bilibili tutorials')
if(process.argv.includes('--prune')){
 for(const name of fs.readdirSync('covers'))if(/^[0-9a-f]{24}\.webp$/.test(name)&&!files.has('covers/'+name))fs.rmSync('covers/'+name)
}
