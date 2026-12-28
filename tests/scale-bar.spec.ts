import {expect,test} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {create} from '../src/model'

test('export a scale bar that measures the same meters as the plan',async({page})=>{
  const items=[create('Room',0,0,{w:31,d:4})]
  await page.goto('/')
  await page.getByTitle('Projects').click()
  await page.getByLabel('Import project').setInputFiles({
    name:'scale.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({name:'Scale',floors:[{name:'Level',height:3,items}]}))
  })
  await expect(page.getByLabel('Project name')).toHaveValue('Scale')
  const exportSvg=async()=>{
    await page.getByTitle('Export & Share').click()
    const [file]=await Promise.all([
      page.waitForEvent('download'),page.getByRole('button',{name:'Export 2D floor plan SVG'}).click()
    ])
    await page.getByTitle('Close',{exact:true}).click()
    return readFile(await file.path(),'utf8')
  }
  const xml=await exportSvg()
  await page.getByTitle('Zoom in').click()
  expect(await exportSvg()).toBe(xml)
  const metrics=await page.evaluate(markup=>{
    const svg=new DOMParser().parseFromString(markup,'image/svg+xml').documentElement
    const legend=svg.querySelector('.scale-bar')!
    return {
      view:svg.getAttribute('viewBox')!.split(' ').map(Number),
      position:legend.getAttribute('transform')!.slice(10,-1).split(' ').map(Number),
      width:Number(legend.querySelector('path')!.getAttribute('d')!.match(/h([\d.]+)/)![1]),
      label:legend.querySelector('text')!.textContent
    }
  },xml)
  expect(metrics.width).toBe(5)
  expect(metrics.label).toBe('5 m')
  const [left,top,width,height]=metrics.view
  expect(metrics.position[0]).toBeGreaterThan(left)
  expect(metrics.position[0]+metrics.width).toBeLessThan(left+width)
  expect(metrics.position[1]).toBeGreaterThan(2)
  expect(metrics.position[1]).toBeLessThan(top+height)
})
