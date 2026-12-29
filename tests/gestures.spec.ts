import {test,expect,type Page} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import type {Viewpoint} from '../src/model'

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})

test.beforeEach(async({page})=>{
  await page.goto('/')
  await page.getByTitle('New design').click()
  await button(page,'Empty project').click()
  await button(page,'Sofa').click()
})

test('Escape cancels the current plan drag and preserves selection',async({page})=>{
  const sofa=page.locator('#plan [data-kind="Sofa"]')
  const original=await sofa.getAttribute('transform')
  await sofa.hover()
  const box=(await sofa.boundingBox())!
  await page.mouse.down()
  await page.mouse.move(box.x+box.width+80,box.y,{steps:4})
  await expect(sofa).not.toHaveAttribute('transform',original!)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(sofa).toHaveAttribute('transform',original!)
  await expect(page.getByLabel('X',{exact:true})).toHaveValue('0')
  await page.getByTitle('Undo').click()
  await expect(sofa).toHaveCount(0)
})

test.describe('Orbit touch',()=>{
  test.use({hasTouch:true})
  test('a second finger converts a sofa drag into a pinch without moving the sofa',async({page})=>{
    test.setTimeout(60000)
    await button(page,'3D').click()
    const canvas=page.locator('.scene canvas')
    await expect(canvas).toBeVisible()
    const box=(await canvas.boundingBox())!
    const x=box.x+box.width/2,y=box.y+box.height/2-15
    const session=await page.context().newCDPSession(page)
    const touch=(type:'touchStart'|'touchMove'|'touchEnd',...offsets:number[])=>
      session.send('Input.dispatchTouchEvent',{type,touchPoints:offsets.map((offset,id)=>({x:x+offset,y,id}))})
    async function save(){
      await page.getByTitle('Camera views').click()
      await page.getByTitle('Save camera view').click()
      await page.getByTitle('Camera views').click()
    }
    await save()
    await touch('touchStart',0)
    await touch('touchMove',-22)
    await touch('touchStart',-22,60)
    await touch('touchMove',-80,120)
    await touch('touchEnd')
    const field=page.getByLabel('X',{exact:true})
    await expect(field).toHaveValue('0')
    await save()
    await page.getByTitle('Reset camera').click()
    await touch('touchStart',0)
    await touch('touchMove',90)
    await touch('touchEnd')
    await expect(field).not.toHaveValue('0')
    await page.getByTitle('Export & Share').click()
    const [file]=await Promise.all([page.waitForEvent('download'),button(page,'Back up project JSON').click()])
    const [before,after]=JSON.parse(await readFile(await file.path(),'utf8')).floors[0].viewpoints
    const distance=(view:Viewpoint)=>Math.hypot(...view.position.map((n,i)=>n-view.target[i]))
    expect(distance(after)).toBeLessThan(distance(before)*.8)
  })
})
