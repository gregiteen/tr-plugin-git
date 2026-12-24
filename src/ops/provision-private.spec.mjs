import { describe,it,expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {provisionPrivate} from './provision-private.mjs';
function fixture(){
 const temp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'tr-provision-'))),root=path.join(temp,'fixture-plugin');fs.mkdirSync(root);
 const git=(args)=>spawnSync('git',args,{cwd:root,encoding:'utf8'});
 git(['init','-q']);
 let repo=null,refs='',calls=[];
 const owner='fixture-owner',name='fixture-plugin',remote='https://github.com/'+owner+'/'+name+'.git';
 const privateRepo={id:123,private:true,visibility:'private',full_name:owner+'/'+name,owner:{login:owner}};
 const ctx={cwd:root,env:{},git:args=>args[0]==='ls-remote'?{status:0,stdout:refs}:git(args)};
 const deps={registered:()=>({directories:[root]}),api:async(_ctx,method,endpoint,body)=>{
  calls.push([method,endpoint,body]);if(endpoint==='/user')return {login:owner};
  if(method==='POST'){expect(body).toEqual({name,private:true,auto_init:false});repo=privateRepo;}
  return repo;
 }};
 return {root,git,ctx,deps,name,remote,privateRepo,calls,setRepo:v=>repo=v,setRefs:v=>refs=v,cleanup:()=>fs.rmSync(temp,{recursive:true,force:true})};
}
describe('private provision',()=>{
 it('creates only after reviewed preview, binds and never pushes',async()=>{
  const f=fixture();try{
   const p=await provisionPrivate(f.ctx,{name:f.name},f.deps);expect(p.action).toBe('create-private');expect(f.calls.some(c=>c[0]==='POST')).toBe(false);
   const r=await provisionPrivate(f.ctx,{name:f.name,revision:p.revision},f.deps);expect(r.private).toBe(true);expect(r.pushed).toBe(false);
   expect(f.git(['remote','get-url','origin']).stdout.trim()).toBe(f.remote);
  }finally{f.cleanup();}
 });
 it('attaches verified empty existing remote and rejects nonempty/public/stale/unregistered',async()=>{
  const f=fixture();try{
   f.setRepo(f.privateRepo);const p=await provisionPrivate(f.ctx,{name:f.name},f.deps);expect(p.action).toBe('attach-empty');
   f.setRefs('abc refs/heads/main');await expect(provisionPrivate(f.ctx,{name:f.name,revision:p.revision},f.deps)).rejects.toThrow(/contains refs/);
   f.setRefs('');f.setRepo({...f.privateRepo,private:false,visibility:'public'});await expect(provisionPrivate(f.ctx,{name:f.name},f.deps)).rejects.toThrow(/private repository/);
   f.setRepo({...f.privateRepo,id:456});await expect(provisionPrivate(f.ctx,{name:f.name,revision:p.revision},f.deps)).rejects.toThrow(/plan changed/);
   await expect(provisionPrivate(f.ctx,{name:f.name},{...f.deps,registered:()=>({directories:[]})})).rejects.toThrow(/not registered/);
   f.setRepo(f.privateRepo);await provisionPrivate(f.ctx,{name:f.name,revision:p.revision},f.deps);expect(f.calls.some(c=>c[0]==='POST')).toBe(false);
  }finally{f.cleanup();}
 });
 it('never overwrites different origin or push URL',async()=>{
  const f=fixture();try{
   f.setRepo(f.privateRepo);f.git(['remote','add','origin','https://github.com/foreign/fixture-plugin.git']);
   await expect(provisionPrivate(f.ctx,{name:f.name},f.deps)).rejects.toThrow(/Existing origin/);
   f.git(['remote','set-url','origin',f.remote]);f.git(['remote','set-url','--push','origin','https://github.com/foreign/fixture-plugin.git']);
   await expect(provisionPrivate(f.ctx,{name:f.name},f.deps)).rejects.toThrow(/push URL/);
  }finally{f.cleanup();}
 });
});
