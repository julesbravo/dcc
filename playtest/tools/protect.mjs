import {randomBytes,createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {readFile,writeFile} from 'node:fs/promises'
import {passwordKey} from '../site/crypto.js'

export async function buildPassword(env){
  if(env.PLAYTEST_PASSWORD?.trim()){
    if(env.PLAYTEST_PASSWORD.trim().length<14)throw Error('Use a playtest password of at least 14 characters.')
    return env.PLAYTEST_PASSWORD.trim()
  }
  if(env.CF_PAGES)throw Error('Set the PLAYTEST_PASSWORD secret in Cloudflare Pages before deploying.')
  // A fresh checkout and CI can exercise the real gate without a production secret.
  const path='.cache/preview-password'
  try{await writeFile(path,randomBytes(18).toString('base64url'),{flag:'wx',mode:0o600})}
  catch(error){if(error.code!=='EEXIST')throw error}
  console.log('Using the local preview password in playtest/'+path)
  return (await readFile(path,'utf8')).trim()
}

export async function protect(game,password){
  const salt=randomBytes(16),wrapIV=randomBytes(12),iv=randomBytes(12)
  const wrappingKey=await passwordKey(password,salt)
  const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt'])
  const raw=await crypto.subtle.exportKey('raw',key)
  const wrapped=await crypto.subtle.encrypt({name:'AES-GCM',iv:wrapIV},wrappingKey,raw)
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,gzipSync(game))
  const base64=data=>Buffer.from(data).toString('base64')
  const release={
    salt:base64(salt),wrapIV:base64(wrapIV),wrapped:base64(wrapped),iv:base64(iv),
    sha256:createHash('sha256').update(game).digest('hex'),
    encryptedSha256:createHash('sha256').update(Buffer.from(encrypted)).digest('hex')
  }
  return {release,body:Buffer.from(encrypted)}
}
