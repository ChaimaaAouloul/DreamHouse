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
