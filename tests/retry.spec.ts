import {test,expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'

test('retry a failed autosave or download unsaved changes before leaving',async({page})=>{
  await page.addInitScript(()=>{
    const put=IDBObjectStore.prototype.put
    const set=Storage.prototype.setItem
    function checkQuota(){
      if(sessionStorage.getItem('simulate-quota'))throw new DOMException('Storage full','QuotaExceededError')
    }
    IDBObjectStore.prototype.put=function(...args){
      checkQuota()
      return put.apply(this,args)
    }
    Storage.prototype.setItem=function(key,value){
      if(key.startsWith('dreamhouse-pending:'))checkQuota()
      return set.call(this,key,value)
    }
  })
  await page.goto('/')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.evaluate(()=>sessionStorage.setItem('simulate-quota','true'))
  const name=page.getByLabel('Project name')
  await name.fill('Rescue design')
  await expect(page.getByRole('alert')).toContainText('Local save failed')
  await page.getByTitle('New design').click()
  const confirm=page.waitForEvent('dialog')
  const open=button('Empty project').click()
  const prompt=await confirm
  expect(prompt.message()).toContain('Discard unsaved changes')
  await prompt.dismiss()
  await open
  await expect(name).toHaveValue('Rescue design')
  await button('Back up').click()
  const [download]=await Promise.all([page.waitForEvent('download'),button('Back up project JSON').click()])
  expect(JSON.parse(await readFile(await download.path(),'utf8')).name).toBe('Rescue design')
  await page.getByTitle('Close',{exact:true}).click()
  await page.evaluate(()=>sessionStorage.removeItem('simulate-quota'))
  await button('Retry save').click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByText('Saved locally')).toBeVisible()
  await page.reload()
  await expect(name).toHaveValue('Rescue design')
})
