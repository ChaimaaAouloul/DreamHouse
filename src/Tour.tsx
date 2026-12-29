import {useEffect,useRef,useState} from 'react'
import {Video,Square} from 'lucide-react'
import {download} from './projects'

type Props={cleanView:()=>void|(()=>void);canvas:()=>HTMLCanvasElement|null;redraw:()=>void}
export function Tour({canvas,redraw,cleanView}:Props){
 const active=useRef<MediaRecorder|null>(null)
 const [recording,setRecording]=useState(false)
 const [error,setError]=useState('')
 function stop(){
 const recorder=active.current
 if(recorder?.state==='recording')recorder.stop()
 }
 useEffect(()=>stop,[])
 const mime=typeof MediaRecorder!=='undefined'&&['video/webm;codecs=vp8','video/webm','video/mp4'].find(v=>MediaRecorder.isTypeSupported(v))
 if(!mime||!HTMLCanvasElement.prototype.captureStream)return null
 function start(type:string){
 const source=canvas()
 if(!source)return
 let restore:void|(()=>void)=undefined
 let stream:MediaStream|undefined
 try{
 restore=cleanView()
 stream=source.captureStream(25)
 const recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:5_000_000})
 const chunks:Blob[]=[]
 recorder.ondataavailable=e=>{if(e.data.size>0)chunks.push(e.data)}
 recorder.onerror=()=>setError('Recording failed. Please try a shorter tour.')
 recorder.onstop=()=>{
 stream?.getTracks().forEach(track=>track.stop())
 restore?.()
 active.current=null
 setRecording(false)
 const blob=new Blob(chunks,{type})
 if(blob.size)download(blob,'DreamHouse-tour.'+(type.includes('mp4')?'mp4':'webm'))
 else setError('The camera did not capture a frame.')
 }
 recorder.start(1000)
 active.current=recorder
 setError('')
 setRecording(true)
 redraw()
 }catch{
 stream?.getTracks().forEach(track=>track.stop())
 restore?.()
 setError('Video capture is unavailable in this browser.')
 }
 }
 return <div className="tour">
 <button title={recording?'Stop and download':'Record walkthrough'} onClick={()=>recording?stop():start(mime)}>
 {recording?<><Square/> Stop & save</>:<Video/>}
 </button>
 {error&&<p role="alert">{error}</p>}
 </div>
}
