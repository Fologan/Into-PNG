import {gunzipSync} from 'fflate'
// Local lossless bundle. No streaming API, network access or persistent cache required.
const source=document.getElementById('source')
try{
 const raw=atob(source.textContent)
 source.remove()
 const bytes=new Uint8Array(raw.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
 const script=document.createElement('script')
 script.textContent=new TextDecoder().decode(gunzipSync(bytes))
 document.head.append(script)
 script.remove()
}catch(e){
 console.error(e)
 document.getElementById('boot').textContent='No se pudo cargar el juego. Abre el HTML completo en tu navegador.'
}
