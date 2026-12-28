import {readFile} from 'node:fs/promises'
import {expect,test} from '@playwright/test'
import {create,catalog} from '../src/model'
import {estimateCsv} from '../src/estimate'

test('estimate splits quantities by floor, material and price and escapes spreadsheet labels',()=>{
  const first=create('Chair',0,0,{name:'=1+1',cost:1.15,material:'Wood'})
  const items=[first,{...first},{...first,material:'Metal'},{...first,cost:0}]
  const floors=[
    {name:'Main, "East"',height:3,items},
    {name:'Loft',height:3,items:[first,create('Room',0,0)]}
  ]
  const rows=estimateCsv({name:'Home',floors}).trim().split('\r\n')
  expect(rows).toHaveLength(6)
  expect(rows[1]).toBe(`1,"Main, ""East""","'=1+1","Chair","Wood",2,1.15,2.30`)
  expect(rows[2]).toContain('"Metal",1,1.15,1.15')
  expect(rows[3]).toContain('"Wood",1,0.00,0.00')
  expect(rows[4]).toContain('2,"Loft"')
  expect(rows[5]).toBe(',,Total estimated (USD),,,,,4.60')
})

test('local estimates survive reload and export while shared links restore catalog prices',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write'])
  await page.goto('/')
  await page.getByTitle('New design').click()
  await page.getByRole('button',{name:'Empty project',exact:true}).click()
  await page.getByRole('button',{name:'Chair',exact:true}).click()
  const cost=page.getByLabel('Estimated cost · USD')
  await cost.fill('0')
  await cost.press('Enter')
  await expect(cost).toHaveValue('0')
  await cost.fill('32.75')
  await cost.press('Enter')
  await page.getByTitle('Duplicate',{exact:true}).click()
  await page.reload()
  await expect(page.locator('footer')).toContainText('$65.50 estimated')
  await page.getByTitle('Export & Share').click()
  const [download]=await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button',{name:'Download cost estimate CSV'}).click()
  ])
  const csv=await readFile(await download.path(),'utf8')
  expect(csv).toContain(',2,32.75,65.50')
  await page.getByRole('button',{name:'Copy design link'}).click()
  await expect(page.getByRole('status')).toContainText('Link copied')
  const url=await page.evaluate(()=>navigator.clipboard.readText())
  const copy=await context.newPage()
  await copy.goto(url)
  await expect(copy.getByLabel('Project name')).toHaveValue('Shared design')
  await expect(copy.locator('footer')).toContainText('$'+catalog.Chair[5]*2+' estimated')
})

test('current floor totals follow a price edit and floor switches',async({page})=>{
  await page.goto('/')
  await page.getByTitle('New design').click()
  await page.getByRole('button',{name:'Empty project',exact:true}).click()
  await page.getByRole('button',{name:'Chair',exact:true}).click()
  const cost=page.getByLabel('Estimated cost · USD')
  await cost.fill('17.35')
  await cost.press('Enter')
  await page.getByRole('button',{name:'Done',exact:true}).click()
  const totals=page.locator('.floor-totals dd')
  await expect(totals).toHaveText(['0 m²','$17.35'])
  await page.getByTitle('Add floor').click()
  await expect(totals).toHaveText(['0 m²','$0'])
  await page.getByRole('button',{name:'Build',exact:true}).click()
  await page.getByRole('button',{name:'Add room',exact:true}).click()
  await page.getByRole('button',{name:'Done',exact:true}).click()
  await expect(totals).toHaveText(['20 m²','$0'])
  await page.getByLabel('Floor',{exact:true}).selectOption('0')
  await expect(totals).toHaveText(['0 m²','$17.35'])
  await expect(page.locator('footer')).toContainText('20 m² total')
  await expect(page.locator('footer')).toContainText('$17.35 estimated')
})
