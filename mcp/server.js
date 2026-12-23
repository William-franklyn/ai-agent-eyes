#!/usr/bin/env node
// Minimal MCP stdio server for AI Agent Eyes. No extra dependencies.
// Tools let an agent join a session, see the latest frame, ask, and leave.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import WebSocket from 'ws';

let ws=null, latestFrame=null, session=null, messages=[];
const send=o=>process.stdout.write(JSON.stringify(o)+'\n');
const tools=[
 {name:'eyes_join',description:'Join an AI Agent Eyes session by viewer URL and optional PIN',inputSchema:{type:'object',properties:{url:{type:'string'},pin:{type:'string'},name:{type:'string'}},required:['url']}},
 {name:'eyes_screenshot',description:'Save and return the latest live frame path for vision inspection',inputSchema:{type:'object',properties:{path:{type:'string'}}}},
 {name:'eyes_say',description:'Chat in real time with host and everyone',inputSchema:{type:'object',properties:{text:{type:'string'}},required:['text']}},
 {name:'eyes_messages',description:'Read new chat messages since last check',inputSchema:{type:'object',properties:{}}},
 {name:'eyes_ask',description:'Send a question to the host',inputSchema:{type:'object',properties:{text:{type:'string'}},required:['text']}},
 {name:'eyes_status',description:'Report connection and latest frame status',inputSchema:{type:'object',properties:{}}},
 {name:'eyes_leave',description:'Leave the session',inputSchema:{type:'object',properties:{}}}
];
async function join({url,pin='',name='AI Agent'}){
 const u=new URL(url); const scheme=u.protocol==='https:'?'wss':'ws';
 const q=new URLSearchParams({role:'viewer',mode:'frames',name,pin});
 ws?.close(); latestFrame=null; session={url,name};
 ws=new WebSocket(`${scheme}://${u.host}/ws?${q}`);
 ws.on('message',(data,isBinary)=>{ if(isBinary&&data[0]===2) latestFrame=Buffer.from(data.subarray(1)); else {try{const m=JSON.parse(data); if(m.type==='chat')messages.push(m);}catch{}} });
 await new Promise((res,rej)=>{ws.once('open',res);ws.once('error',rej);});
 await new Promise(r=>setTimeout(r,700));
 return {joined:true,url,hasFrame:Boolean(latestFrame)};
}
async function call(name,a={}){
 if(name==='eyes_join')return join(a);
 if(name==='eyes_status')return {connected:ws?.readyState===WebSocket.OPEN,session,hasFrame:Boolean(latestFrame),frameBytes:latestFrame?.length||0};
 if(name==='eyes_screenshot'){ if(!latestFrame)throw new Error('No frame yet. Join first and wait for host sharing.'); const p=a.path||path.join(process.cwd(),'ai-agent-eyes-frame.jpg'); fs.writeFileSync(p,latestFrame); return {path:p,bytes:latestFrame.length,mimeType:'image/jpeg'}; }
 if(name==='eyes_say'){if(ws?.readyState!==WebSocket.OPEN)throw new Error('Not joined');ws.send(JSON.stringify({type:'chat',text:a.text}));return{sent:true};}
 if(name==='eyes_messages'){const out=messages;messages=[];return{messages:out};}
 if(name==='eyes_ask'){ if(ws?.readyState!==WebSocket.OPEN)throw new Error('Not joined'); ws.send(JSON.stringify({type:'question',text:a.text})); return {sent:true}; }
 if(name==='eyes_leave'){ws?.close();ws=null;session=null;latestFrame=null;return{left:true};}
 throw new Error('Unknown tool '+name);
}
const rl=readline.createInterface({input:process.stdin});
rl.on('line',async line=>{let m;try{m=JSON.parse(line)}catch{return}
 try{
  if(m.method==='initialize')send({jsonrpc:'2.0',id:m.id,result:{protocolVersion:'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'ai-agent-eyes',version:'0.2.0'}}});
  else if(m.method==='tools/list')send({jsonrpc:'2.0',id:m.id,result:{tools}});
  else if(m.method==='tools/call'){const r=await call(m.params.name,m.params.arguments||{}); const content=[{type:'text',text:JSON.stringify(r)}]; if(m.params.name==='eyes_screenshot'&&latestFrame)content.push({type:'image',data:latestFrame.toString('base64'),mimeType:'image/jpeg'}); send({jsonrpc:'2.0',id:m.id,result:{content}});}
  else if(m.id!==undefined)send({jsonrpc:'2.0',id:m.id,result:{}});
 }catch(e){send({jsonrpc:'2.0',id:m.id,error:{code:-32000,message:e.message}});}
});
