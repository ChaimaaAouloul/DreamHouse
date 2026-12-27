import {expect,test} from '@playwright/test'
import {attach,create,customRoom} from '../src/model'
import {parse} from '../src/projects'
import {template,templates} from '../src/templates'

test('all template backups preserve their contents',()=>{
 for(const name of templates){
 const json=JSON.stringify(template(name))
 expect(parse(json)).toEqual(JSON.parse(json))
 }
})

test('validate opening hosts against the actual polygon on their floor',()=>{
 const room=customRoom([{x:0,y:0},{x:4,y:0},{x:2,y:4}],2.8)!
 const door=attach(create('Door',2,0),[room])
 const backup=()=>JSON.stringify({name:'Plan',floors:[{name:'First',height:2.8,items:[door,room]}]})
 expect(parse(backup()).floors[0].items[0].anchor).toEqual(door.anchor)
 for(const side of [3,1.5]){
 door.anchor!.side=side
 expect(()=>parse(backup())).toThrow('invalid wall')
 }
 door.anchor={id:door.id,side:0,fraction:0}
 expect(()=>parse(backup())).toThrow('invalid wall')
})

test('exterior settings round trip and reject invalid terrain or direction',()=>{
 const project=template('Cozy cabin')
 project.environment={terrain:'Snow',sunAngle:270}
 const backup=JSON.stringify(project)
 expect(parse(backup).environment).toEqual(project.environment)
 expect(()=>parse(backup.replace('"Snow"','"unknown"'))).toThrow('Invalid terrain')
 expect(()=>parse(backup.replace('"sunAngle":270','"sunAngle":370'))).toThrow('out of range')
})

test('large compact backups retain all 2,000 polygon rooms and Unicode labels',()=>{
 const outline=Array.from({length:24},(_,n)=>({x:.5*Math.cos(n*Math.PI/12),y:.5*Math.sin(n*Math.PI/12)}))
 const items=Array.from({length:2000},(_,n)=>create('Room',n%40,Math.floor(n/40),{outline,name:'غرفة'}))
 const backup=JSON.stringify({name:'Large backup',floors:[{name:'Ground',items,height:2.8}]})
 expect(Buffer.byteLength(backup)).toBeGreaterThan(2_000_000)
 const restored=parse(backup)
 expect(restored.floors[0].items).toHaveLength(2000)
 expect(restored.floors[0].items.at(-1)).toEqual(items.at(-1))
})
