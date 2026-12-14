import {passwordKey} from './crypto.js'

const form=document.querySelector('form')
const field=form.querySelector('input')
const submit=form.querySelector('button')
const feedback=document.querySelector('#feedback')
const release=JSON.parse(form.dataset.release)
const decode=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0))
const session='dcc.playtest'

function ready(message){
  submit.disabled=field.disabled=false
  feedback.textContent=message
}

async function openGame(raw){
  feedback.textContent='Loading Floor One…'
  try{
    const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
    const response=await fetch('/play/game.bin',{cache:'no-store'})
    if(!response.ok)throw Error()
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(release.iv)},key,await response.arrayBuffer())
    const stream=new Response(data).body.pipeThrough(new DecompressionStream('gzip'))
    const html=await new Response(stream).text()
    // Allow a reload in the same tab without retaining the playtest password.
    try{sessionStorage.setItem(session,JSON.stringify({iv:release.iv,key:btoa(String.fromCharCode(...raw))}))}catch{}
    document.open()
    document.write(html)
    document.close()
  }catch{
    try{sessionStorage.removeItem(session)}catch{}
    ready('Couldn’t load the game. Check your connection and reload this page.')
  }
}

form.addEventListener('submit',async event=>{
  event.preventDefault()
  if(submit.disabled)return
  submit.disabled=field.disabled=true
  field.removeAttribute('aria-invalid')
  feedback.textContent='Checking password…'
  let raw
  try{
    const key=await passwordKey(field.value.trim(),decode(release.salt))
    raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(release.wrapIV)},key,decode(release.wrapped))
  }catch{
    field.setAttribute('aria-invalid','true')
    ready('That password didn’t work. Check your latest DM from Dyno and try again.')
    field.focus()
    field.select()
    return
  }
  field.value=''
  await openGame(new Uint8Array(raw))
})

let saved
try{saved=JSON.parse(sessionStorage.getItem(session))}catch{}
if(!crypto.subtle||!window.DecompressionStream){
  feedback.textContent='Open this page over HTTPS in an up-to-date browser to play.'
}else if(saved?.iv===release.iv&&/^[A-Za-z0-9+/]{43}=$/.test(saved.key)){
  await openGame(decode(saved.key))
}else ready('')
