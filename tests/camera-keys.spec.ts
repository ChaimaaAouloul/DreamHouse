import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {Vector3,Spherical} from 'three'
import type {Project,Viewpoint} from '../src/model'

function orbit(view:Viewpoint){
  const offset=new Vector3(...view.position).sub(new Vector3(...view.target))
  return new Spherical().setFromVector3(offset)
}

test('keyboard camera controls turn and zoom without shifting the target or editing fields',async({page})=>{
  test.setTimeout(60000)
  await page.goto('/')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('3D').click()
  await page.getByTitle('Camera views').click()
  const save=page.getByTitle('Save camera view')
  await save.click()
  await page.getByLabel('View name').focus()
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('-')
  await save.click()
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Shift+ArrowUp')
  await page.keyboard.press('=')
  await save.click()
  await page.keyboard.press('-')
  await save.click()
  await button('Walk').click()
  await expect(button('Orbit')).toBeVisible()
  await save.click()
  await page.keyboard.press('Shift+ArrowLeft')
  await page.keyboard.press('Shift+ArrowDown')
  await save.click()
  await page.getByTitle('Export & Share').click()
  const [file]=await Promise.all([page.waitForEvent('download'),button('Back up project JSON').click()])
  const project:Project=JSON.parse(await readFile(await file.path(),'utf8'))
  const [start,typed,closer,farther,walk,turned]=project.floors[0].viewpoints!
  expect(typed.position).toEqual(start.position)
  expect(typed.name).toBe('-')
  const step=Math.PI/36
  expect(closer.target).toEqual(start.target)
  expect(orbit(closer).phi).toBeCloseTo(orbit(start).phi-step)
  expect(orbit(closer).theta).toBeCloseTo(orbit(start).theta-step)
  expect(orbit(closer).radius).toBeCloseTo(orbit(start).radius/1.1)
  expect(orbit(farther).radius).toBeCloseTo(orbit(start).radius)
  expect(turned.walk).toBe(true)
  expect(turned.position).toEqual(walk.position)
  expect(turned.rotation[0]).toBeCloseTo(walk.rotation[0]-step)
  expect(turned.rotation[1]).toBeCloseTo(walk.rotation[1]+step)
})
