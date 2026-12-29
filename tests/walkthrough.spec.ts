import {test,expect} from '@playwright/test'
import {template} from '../src/templates'
import {type Viewpoint} from '../src/model'
import {walkPose} from '../src/walkthrough'

const entrance:Viewpoint={id:'entrance',name:'Entrance',walk:true,position:[0,1.6,1.7],target:[0,0,0],rotation:[0,0]}
const window:Viewpoint={...entrance,id:'window',name:'Window',position:[1.8,1.6,0],rotation:[-.1,1.4]}

test('camera interpolation follows the shorter turn across the angle boundary',()=>{
 const start={...entrance,rotation:[0,3] as Viewpoint['rotation']}
 const end={...window,rotation:[0,-3] as Viewpoint['rotation']}
 const middle=walkPose(start,end,.5)
 expect(middle.yaw).toBeCloseTo(Math.PI)
 expect(middle.position).toEqual([.9,1.6,.85])
 expect(walkPose(start,end,2).position).toEqual(end.position)
})

test('play a saved walkthrough, cancel, then record to the final view',async({page})=>{
 test.setTimeout(60000)
 await page.goto('/')
 const cabin=template('Cozy cabin')
 cabin.floors[0].viewpoints=[window,entrance]
 await page.getByTitle('Projects').click()
 await page.getByLabel('Import project').setInputFiles({
 name:'cabin-tour.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(cabin))
 })
 await page.getByRole('button',{name:'3D',exact:true}).click()
 await page.getByTitle('Camera views').click()
 await expect(page.getByTitle('Move Window earlier')).toBeDisabled()
 await page.getByTitle('Move Entrance earlier').click()
 await expect(page.getByTitle('Move Window later')).toBeDisabled()
 await page.getByTitle('Camera views').click()
 await page.getByRole('button',{name:'Walk',exact:true}).click()
 const play=page.getByRole('button',{name:'Play walkthrough'})
 await play.click()
 const stop=page.getByRole('button',{name:'Stop playback'})
 await expect(stop).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(play).toBeVisible()
 await page.getByTitle('Record walkthrough').click()
 await play.click()
 await expect(play).toBeVisible({timeout:15000})
 const [video]=await Promise.all([page.waitForEvent('download'),page.getByTitle('Stop and download').click()])
 const fs=await import('node:fs')
 expect(fs.statSync((await video.path())!).size).toBeGreaterThan(250)
 await page.getByTitle('Camera views').click()
 await page.getByLabel('View name').fill('Final pose')
 await page.getByTitle('Save camera view').click()
 await page.getByTitle('Export & Share').click()
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Back up project JSON'}).click()])
 const saved=JSON.parse(fs.readFileSync((await download.path())!,'utf8')).floors[0].viewpoints.at(-1)
 expect(saved.position).toEqual(window.position)
 expect(saved.rotation[1]).toBeCloseTo(window.rotation[1])
})

test('reorder camera views on mobile, undo, redo and reload',async({page})=>{
 test.setTimeout(60000)
 await page.setViewportSize({width:360,height:720})
 await page.goto('/')
 const cabin=template('Cozy cabin')
 cabin.floors[0].viewpoints=[entrance,window]
 await page.getByTitle('Projects').click()
 await page.getByLabel('Import project').setInputFiles({
   name:'reorder.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(cabin))
 })
 async function showViews(){
   await page.getByRole('button',{name:'3D',exact:true}).click()
   await page.getByTitle('Camera views').click()
 }
 await showViews()
 const first=page.locator('.views-panel .row').first()
 await expect(page.locator('.views-panel')).toBeInViewport({ratio:.99})
 await page.getByTitle('Move Entrance later').click()
 await expect(first).toHaveText('Window')
 await page.getByTitle('Undo').click()
 await expect(first).toHaveText('Entrance')
 await page.getByTitle('Redo').click()
 await expect(first).toHaveText('Window')
 await page.reload()
 await showViews()
 await expect(first).toHaveText('Window')
})

test('walk along a rotated wall, pass doors and stop at windows',async()=>{
 const {create,solids,world,local,rotate}=await import('../src/model')
 const {walkStep,walkStart}=await import('../src/walkthrough')
 const room=create('Room',0,0,{w:3,d:1})
 const start=walkStart(room,[],[room,create('Wall',0,0)])
 expect(Math.abs(start.y)).toBeGreaterThan(.24)
 expect(Math.abs(start.y)).toBeLessThan(.5)
 const wall=create('Wall',3,-2,{angle:37,w:7})
 const door=create('Door',3,-2,{angle:37})
 const pane=create('Window',0,0,{...world({x:2,y:0},wall),angle:37,elevation:0,h:2})
 const barriers=[...solids(wall,[door,pane]),pane]
 function advance(x:number,sideways=0){
   let point=world({x,y:.6},wall)
   const delta=rotate({x:sideways,y:-.12},wall.angle)
   for(let i=0;i<10;i++)point=walkStep(point,delta,barriers,1.6)
   return local(point,wall)
 }
 expect(advance(0).y).toBeCloseTo(-.6)
 expect(advance(2).y).toBeCloseTo(.25)
 const slide=advance(-2,.05)
 expect(slide.y).toBeCloseTo(.24)
 expect(slide.x).toBeCloseTo(-1.5)
})

test('avoid walls in Walk and switch back to free movement',async({page})=>{
 test.setTimeout(60000)
 const {create}=await import('../src/model')
 const items=[create('Room',0,0,{w:3,d:2}),create('Wall',0,0)]
 const project={name:'Walk test',floors:[{name:'Ground',height:2.8,items}]}
 await page.goto('/')
 await page.getByTitle('Projects').click()
 await page.getByLabel('Import project').setInputFiles({
   name:'walk.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))
 })
 const button=(name:string)=>page.getByRole('button',{name,exact:true})
 await button('3D').click()
 await button('Walk').click()
 const toggle=page.getByTitle('Avoid walls')
 await toggle.click()
 await expect(toggle).toHaveAttribute('aria-pressed','true')
 await page.getByTitle('Camera views').click()
 async function advance(name:string){
   await page.keyboard.down('w')
   await page.evaluate(async()=>{
     for(let frame=0;frame<14;frame++)await new Promise(requestAnimationFrame)
   })
   await page.keyboard.up('w')
   await page.getByLabel('View name').fill(name)
   await page.getByTitle('Save camera view').click()
   await expect(button(name)).toBeVisible()
 }
 await advance('Blocked')
 await toggle.click()
 await expect(toggle).toHaveAttribute('aria-pressed','false')
 await advance('Free')
 await page.getByTitle('Export & Share').click()
 const [download]=await Promise.all([page.waitForEvent('download'),button('Back up project JSON').click()])
 const fs=await import('node:fs')
 const [blocked,free]=JSON.parse(fs.readFileSync((await download.path())!,'utf8')).floors[0].viewpoints
 expect(blocked.position[2]).toBeCloseTo(.24)
 expect(free.position[2]).toBeLessThan(0)
})
