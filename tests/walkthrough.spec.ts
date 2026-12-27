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
 await page.goto('/')
 const cabin=template('Cozy cabin')
 cabin.floors[0].viewpoints=[entrance,window]
 await page.getByTitle('Projects').click()
 await page.locator('input[type=file]').setInputFiles({
 name:'cabin-tour.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(cabin))
 })
 await page.getByRole('button',{name:'3D',exact:true}).click()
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
