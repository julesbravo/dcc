import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {randomBytes} from 'node:crypto'
import {buildPassword,protect} from '../tools/protect.mjs'
import {passwordKey} from '../site/crypto.js'

test('Pages refuses to build with a missing, blank or short password',async()=>{
  for(const value of [undefined,'   ','too-short']){
    await assert.rejects(buildPassword({CF_PAGES:'1',PLAYTEST_PASSWORD:value}),/password/i)
  }
})

test('the release needs its password and detects modified ciphertext',async()=>{
  const game=Buffer.from('<html>window.ART=private game data</html>')
  const password=randomBytes(20).toString('hex')
  const {release,body}=await protect(game,password)
  assert.ok(!body.includes('window.ART='))
  assert.ok(!JSON.stringify(release).includes(password))
  const bytes=str=>Buffer.from(str,'base64')
  const unlock=async value=>{
    const key=await passwordKey(value,bytes(release.salt))
    return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(release.wrapIV)},key,bytes(release.wrapped))
  }
  await assert.rejects(unlock(password+'x'),{name:'OperationError'})
  const key=await crypto.subtle.importKey('raw',await unlock(password),'AES-GCM',false,['decrypt'])
  const decrypt=()=>crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(release.iv)},key,body)
  assert.deepEqual(gunzipSync(Buffer.from(await decrypt())),game)
  body[0]^=1
  await assert.rejects(decrypt(),{name:'OperationError'})
})
